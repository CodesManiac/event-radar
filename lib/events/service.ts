/**
 * Events service: merges provider results into one normalized, sorted,
 * paginated feed.
 *
 * - Only providers that can answer a query are called; unsupported providers
 *   are neither failures nor sources of misleading empty totals.
 * - Providers run in parallel; a failing relevant provider degrades the feed
 *   to partial results (surfaced through `sources`) instead of failing the page.
 * - Pagination stays bounded and results are deduplicated on the normalized,
 *   source-prefixed id. Counts are only called exact when every relevant
 *   provider succeeded and reported that its inventory was exhausted.
 * - Successful responses are cached in-process for a short window and
 *   identical concurrent requests share one provider round-trip.
 */

import { epochMs } from "./datetime";
import { isRateLimitError } from "./http";
import type { EventProvider } from "./provider";
import { bushdrumProvider } from "./providers/bushdrum";
import { nawheProvider } from "./providers/nawhe";
import {
  cityHasCoverage,
  providerSupportsCategory,
  providerSupportsCity,
  PROVIDER_CAPABILITIES,
  type ProviderKey,
} from "./taxonomy";
import {
  EventsError,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  type EventItem,
  type EventQuery,
  type EventsPage,
} from "./types";
import { eventIsUpcoming } from "./upcoming";

export { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE };

/** Providers configured for this deployment (keyless, verified contracts). */
export const EVENT_PROVIDERS: EventProvider[] = [bushdrumProvider, nawheProvider];

/** Deepest reachable first-item offset across all providers combined. */
export const MAX_OFFSET = 200;

const DEFAULT_CACHE_TTL_MS = 60_000;
const CACHE_MAX_ENTRIES = 100;

function byStartDate(left: EventItem, right: EventItem): number {
  const diff = epochMs(left.startDate) - epochMs(right.startDate);
  if (diff !== 0) return diff;
  // Stable tie-break so chunked provider pages paginate deterministically.
  return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
}

function emptyPage(query: EventQuery): EventsPage {
  return {
    events: [],
    total: 0,
    page: query.page,
    size: query.size,
    hasMore: false,
    totalIsExact: true,
    sources: [],
  };
}

/**
 * Test stubs inject arbitrary source names; real providers are filtered by the
 * capability map so unrelated sources are never counted as failed.
 */
function isKnownProvider(source: string): source is ProviderKey {
  return Object.prototype.hasOwnProperty.call(PROVIDER_CAPABILITIES, source);
}

export interface EventsService {
  getEvents(query: EventQuery): Promise<EventsPage>;
  clearCache(): void;
}

/**
 * Builds an events service over an explicit provider list. The production
 * singleton below uses the configured providers; tests inject stubs.
 */
export function createEventsService(
  providers: EventProvider[],
  options: { cacheTtlMs?: number } = {},
): EventsService {
  const cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
  const responseCache = new Map<string, { page: EventsPage; expires: number }>();
  const inFlight = new Map<string, Promise<EventsPage>>();

  function readCache(key: string): EventsPage | null {
    const entry = responseCache.get(key);
    if (!entry) return null;
    if (entry.expires < Date.now()) {
      responseCache.delete(key);
      return null;
    }
    return entry.page;
  }

  function writeCache(key: string, page: EventsPage): void {
    if (responseCache.size >= CACHE_MAX_ENTRIES) {
      const oldest = responseCache.keys().next().value;
      if (oldest !== undefined) responseCache.delete(oldest);
    }
    responseCache.set(key, { page, expires: Date.now() + cacheTtlMs });
  }

  async function runProviders(query: EventQuery, need: number): Promise<EventsPage> {
    if (!cityHasCoverage(query.city)) return emptyPage(query);

    const relevant = providers.filter((provider) => {
      if (!provider.isAvailable) return false;
      if (!isKnownProvider(provider.source)) return true;
      return (
        providerSupportsCity(provider.source, query.city) &&
        providerSupportsCategory(provider.source, query.category)
      );
    });

    // A category or city no configured provider can answer is an honest empty
    // result, not a provider failure.
    if (relevant.length === 0) return emptyPage(query);

    const offset = (query.page - 1) * query.size;
    const settled = await Promise.allSettled(
      relevant.map((provider) =>
        provider.fetchEvents({
          keyword: query.keyword,
          cityId: query.city,
          category: query.category,
          startDate: query.startDate,
          endDate: query.endDate,
          need,
        }),
      ),
    );

    const merged = new Map<string, EventItem>();
    const sources: EventsPage["sources"] = [];
    let summedTotal = 0;
    let duplicateCount = 0;
    let successCount = 0;
    let totalIsExact = true;
    let mayHaveMore = false;
    let sawRateLimit = false;

    settled.forEach((result, index) => {
      const source = relevant[index].source;

      if (result.status === "fulfilled") {
        successCount += 1;
        const value = result.value;
        const seen = new Set<string>();

        for (const event of value.events) {
          // Defensive backstop: adapters already apply the same rule locally.
          if (!eventIsUpcoming(event)) continue;
          if (seen.has(event.id)) continue;
          seen.add(event.id);
          if (!merged.has(event.id)) merged.set(event.id, event);
        }

        duplicateCount += Math.max(0, value.events.length - seen.size);
        summedTotal += Math.max(0, value.total);
        if (value.complete !== true) totalIsExact = false;
        if (value.mayHaveMore === true) mayHaveMore = true;
        sources.push({ source, state: "ok" });
        return;
      }

      const rateLimited = isRateLimitError(result.reason);
      sawRateLimit = sawRateLimit || rateLimited;
      totalIsExact = false;
      sources.push({ source, state: rateLimited ? "rate-limited" : "error" });
      // Server-side diagnostics only; never returned to the client.
      console.error(`[events] provider "${source}" failed`, result.reason);
    });

    if (successCount === 0) {
      throw sawRateLimit
        ? new EventsError(
            "rate_limited",
            "The event sources are receiving too many requests right now. Please try again shortly.",
          )
        : new EventsError(
            "provider_unavailable",
            "We could not reach the event sources. Please try again shortly.",
          );
    }

    const total = Math.max(0, summedTotal - duplicateCount);
    const events = [...merged.values()].sort(byStartDate).slice(offset, offset + query.size);
    const nextOffset = offset + query.size;

    return {
      events,
      total,
      page: query.page,
      size: query.size,
      // Never promise a page past the reachable window or a page we know is
      // empty. An upper-bound total alone is not enough: some provider must
      // still report continuation information.
      hasMore: nextOffset <= MAX_OFFSET && offset + events.length < total && mayHaveMore,
      totalIsExact,
      sources,
    };
  }

  return {
    async getEvents(query: EventQuery): Promise<EventsPage> {
      const offset = (query.page - 1) * query.size;
      if (offset > MAX_OFFSET) {
        throw new EventsError("invalid_query", "That page is beyond the available results.");
      }

      const key = JSON.stringify(query);
      const cached = readCache(key);
      if (cached) return cached;

      const pending = inFlight.get(key);
      if (pending) return pending;

      // Bounded upstream request: ask only for enough leading items to fill
      // this page. Providers report whether that exhausted their inventory.
      const task = runProviders(query, offset + query.size)
        .then((page) => {
          writeCache(key, page);
          return page;
        })
        .finally(() => {
          inFlight.delete(key);
        });

      inFlight.set(key, task);
      return task;
    },

    clearCache(): void {
      responseCache.clear();
      inFlight.clear();
    },
  };
}

export const eventsService = createEventsService(EVENT_PROVIDERS);

/** Returns one page of normalized events, or throws an `EventsError`. */
export function getEvents(query: EventQuery): Promise<EventsPage> {
  return eventsService.getEvents(query);
}

/** Clears cached responses (used by tests). */
export function clearEventsCache(): void {
  eventsService.clearCache();
}
