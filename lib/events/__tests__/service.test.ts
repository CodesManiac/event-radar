import { beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, todayInAppZone } from "../datetime";
import { ProviderHttpError } from "../http";
import type { EventProvider, ProviderQuery, ProviderResult } from "../provider";
import { createEventsService, MAX_OFFSET } from "../service";
import { EventsError, type EventItem, type EventQuery } from "../types";

const today = todayInAppZone();
const day = (offset: number) => addDays(today, offset);
const at = (offset: number) => `${day(offset)}T10:00:00+01:00`;

function event(
  source: string,
  id: string,
  startDate: string,
  endDate: string | null = null,
): EventItem {
  return {
    id: `${source}:${id}`,
    source,
    title: `Event ${id}`,
    description: null,
    imageUrl: null,
    startDate,
    isDateOnly: false,
    endDate,
    timezone: "Africa/Lagos",
    venue: null,
    city: "Lagos",
    country: "NG",
    isOnline: null,
    category: "music",
    sourceCategory: "music",
    url: "https://example.com/event",
    priceMin: null,
    priceMax: null,
    currency: null,
    isFree: null,
  };
}

function stubProvider(
  source: string,
  events: EventItem[],
  options: {
    total?: number;
    failWith?: Error;
    complete?: boolean;
    mayHaveMore?: boolean;
  } = {},
): EventProvider & { calls: number } {
  const provider = {
    source,
    isAvailable: true,
    calls: 0,
    async fetchEvents(query: ProviderQuery): Promise<ProviderResult> {
      provider.calls += 1;
      if (options.failWith) throw options.failWith;
      const returned = events.slice(0, query.need);
      return {
        events: returned,
        total: options.total ?? events.length,
        // Real providers flip these as their inventory is exhausted; model
        // that here so pagination tests exercise the same transition.
        complete: options.complete ?? returned.length >= events.length,
        mayHaveMore: options.mayHaveMore ?? returned.length < events.length,
      };
    },
  };
  return provider;
}

function query(overrides: Partial<EventQuery> = {}): EventQuery {
  return {
    keyword: null,
    city: null,
    category: null,
    startDate: null,
    endDate: null,
    page: 1,
    size: 2,
    ...overrides,
  };
}

beforeEach(() => {
  // Provider failures are logged server-side; keep test output clean.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("createEventsService", () => {
  it("merges providers into one feed sorted by start date", async () => {
    const service = createEventsService([
      stubProvider("alpha", [event("alpha", "a1", at(10))]),
      stubProvider("beta", [event("beta", "b1", at(1)), event("beta", "b2", at(5))]),
    ]);

    const page = await service.getEvents(query({ size: 10 }));

    expect(page.events.map((item) => item.id)).toEqual(["beta:b1", "beta:b2", "alpha:a1"]);
    expect(page.total).toBe(3);
    expect(page.totalIsExact).toBe(true);
    expect(page.hasMore).toBe(false);
    expect(page.sources).toEqual([
      { source: "alpha", state: "ok" },
      { source: "beta", state: "ok" },
    ]);
  });

  it("paginates without duplicates or gaps", async () => {
    const service = createEventsService([
      stubProvider("alpha", [
        event("alpha", "a1", at(1)),
        event("alpha", "a2", at(2)),
        event("alpha", "a3", at(4)),
      ], { total: 3 }),
      stubProvider("beta", [event("beta", "b1", at(3))]),
    ]);

    const first = await service.getEvents(query({ page: 1, size: 2 }));
    const second = await service.getEvents(query({ page: 2, size: 2 }));

    expect(first.events.map((item) => item.id)).toEqual(["alpha:a1", "alpha:a2"]);
    expect(first.hasMore).toBe(true);
    expect(second.events.map((item) => item.id)).toEqual(["beta:b1", "alpha:a3"]);
    expect(second.hasMore).toBe(false);

    const seen = new Set([...first.events, ...second.events].map((item) => item.id));
    expect(seen.size).toBe(4);
  });

  it("deduplicates repeated ids conservatively, never merging distinct events", async () => {
    const shared = event("alpha", "1", at(1));
    const service = createEventsService([
      stubProvider("alpha", [shared, { ...shared }]),
      stubProvider("beta", [event("beta", "1", at(1))]),
    ]);

    const page = await service.getEvents(query({ size: 10 }));

    expect(page.events.map((item) => item.id)).toEqual(["alpha:1", "beta:1"]);
    expect(page.total).toBe(2);
  });

  it("degrades to partial results when one provider fails", async () => {
    const service = createEventsService([
      stubProvider("alpha", [], { failWith: new ProviderHttpError("alpha", 500) }),
      stubProvider("beta", [event("beta", "b1", at(1))]),
    ]);

    const page = await service.getEvents(query());

    expect(page.events.map((item) => item.id)).toEqual(["beta:b1"]);
    expect(page.totalIsExact).toBe(false);
    expect(page.sources).toEqual([
      { source: "alpha", state: "error" },
      { source: "beta", state: "ok" },
    ]);
  });

  it("reports rate limiting distinctly when every provider is throttled", async () => {
    const service = createEventsService([
      stubProvider("alpha", [], { failWith: new ProviderHttpError("alpha", 429) }),
      stubProvider("beta", [], { failWith: new ProviderHttpError("beta", 429) }),
    ]);

    await expect(service.getEvents(query())).rejects.toMatchObject({ code: "rate_limited" });
  });

  it("fails with provider_unavailable when no relevant provider responds", async () => {
    const service = createEventsService([
      stubProvider("alpha", [], { failWith: new Error("socket hang up") }),
      stubProvider("beta", [], { failWith: new Error("dns failure") }),
    ]);

    await expect(service.getEvents(query())).rejects.toMatchObject({
      code: "provider_unavailable",
    });
  });

  it("caches responses and reuses in-flight requests", async () => {
    const alpha = stubProvider("alpha", [event("alpha", "a1", at(1))]);
    const service = createEventsService([alpha]);

    await service.getEvents(query());
    await service.getEvents(query());
    expect(alpha.calls).toBe(1);

    service.clearCache();
    await service.getEvents(query());
    expect(alpha.calls).toBe(2);
  });

  it("shares one provider round-trip between identical concurrent queries", async () => {
    let release!: (result: ProviderResult) => void;
    const pending = new Promise<ProviderResult>((resolve) => {
      release = resolve;
    });
    const provider: EventProvider & { calls: number } = {
      source: "alpha",
      isAvailable: true,
      calls: 0,
      fetchEvents() {
        provider.calls += 1;
        return pending;
      },
    };
    const service = createEventsService([provider]);

    const first = service.getEvents(query());
    const second = service.getEvents(query());
    expect(provider.calls).toBe(1);

    release({
      events: [event("alpha", "a1", at(1))],
      total: 1,
      complete: true,
      mayHaveMore: false,
    });
    const [firstPage, secondPage] = await Promise.all([first, second]);

    expect(firstPage).toEqual(secondPage);
    expect(provider.calls).toBe(1);
  });

  it("rejects pages beyond the bounded window", async () => {
    const service = createEventsService([stubProvider("alpha", [])]);
    const page = Math.floor(MAX_OFFSET / 10) + 3; // offset 210 at size 10
    await expect(service.getEvents(query({ page, size: 10 }))).rejects.toBeInstanceOf(EventsError);
  });

  it("marks counts exact only when every relevant provider is successful and exhausted", async () => {
    const service = createEventsService([
      stubProvider("alpha", [event("alpha", "a1", at(1))]),
      stubProvider("beta", [event("beta", "b1", at(2))], { complete: false, mayHaveMore: true }),
    ]);

    const page = await service.getEvents(query({ size: 10 }));

    expect(page.total).toBe(2);
    expect(page.totalIsExact).toBe(false);
    expect(page.hasMore).toBe(false);
  });

  it("qualifies upper-bound totals when a provider truncates its inventory", async () => {
    const service = createEventsService([
      stubProvider("alpha", [event("alpha", "a1", at(1)), event("alpha", "a2", at(2))], {
        total: 9,
        complete: false,
        mayHaveMore: true,
      }),
    ]);

    const page = await service.getEvents(query());

    expect(page.total).toBe(9);
    expect(page.events).toHaveLength(2);
    expect(page.totalIsExact).toBe(false);
    expect(page.hasMore).toBe(true);
  });

  it("skips providers that cannot answer a query instead of counting them as failures", async () => {
    const bushdrum = stubProvider("bushdrum", [event("bushdrum", "b1", at(1))]);
    const nawhe = stubProvider("nawhe", [event("nawhe", "n1", at(2))]);
    const service = createEventsService([bushdrum, nawhe]);

    const page = await service.getEvents(query({ city: "ibadan", size: 10 }));

    expect(bushdrum.calls).toBe(0);
    expect(nawhe.calls).toBe(1);
    expect(page.events.map((item) => item.id)).toEqual(["nawhe:n1"]);
    expect(page.sources).toEqual([{ source: "nawhe", state: "ok" }]);
    expect(page.totalIsExact).toBe(true);
  });

  it("answers unsupported legacy cities without calling any provider", async () => {
    const bushdrum = stubProvider("bushdrum", [event("bushdrum", "b1", at(1))]);
    const nawhe = stubProvider("nawhe", [event("nawhe", "n1", at(2))]);
    const service = createEventsService([bushdrum, nawhe]);

    const page = await service.getEvents(query({ city: "port-harcourt", size: 10 }));

    expect(bushdrum.calls).toBe(0);
    expect(nawhe.calls).toBe(0);
    expect(page).toMatchObject({ events: [], total: 0, hasMore: false, totalIsExact: true, sources: [] });
  });

  it("does not promise another page at the bounded edge", async () => {
    const service = createEventsService([
      stubProvider("alpha", [event("alpha", "a1", at(1))], {
        total: 500,
        complete: false,
        mayHaveMore: true,
      }),
    ]);

    const page = await service.getEvents(query({ page: MAX_OFFSET / 20 + 1, size: 20 }));

    expect(page.hasMore).toBe(false);
  });

  it("drops expired events but keeps an ongoing event with a valid future end", async () => {
    const service = createEventsService([
      stubProvider("alpha", [
        event("alpha", "expired", at(-5)),
        event("alpha", "ongoing", at(-5), at(2)),
        event("alpha", "future", at(1)),
      ]),
    ]);

    const page = await service.getEvents(query({ size: 10 }));

    expect(page.events.map((item) => item.id)).toEqual(["alpha:ongoing", "alpha:future"]);
    expect(page.total).toBe(2);
  });
});
