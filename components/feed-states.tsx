import Link from "next/link";
import type { ReactNode } from "react";
import { eventsHref } from "@/lib/events/href";
import { cityHasCoverage, findCity, sourceLabel } from "@/lib/events/taxonomy";
import type { EventQuery, EventsError, SourceStatus } from "@/lib/events/types";
import { RadarMark } from "./radar-mark";

function StateShell({
  title,
  role,
  children,
}: {
  title: string;
  role?: "alert" | "status";
  children: ReactNode;
}) {
  return (
    <div
      role={role}
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy-700 bg-navy-800/60 px-6 py-14 text-center"
    >
      <RadarMark className="mb-4 h-10 w-10 text-indigo/60" aria-hidden="true" />
      <h3 className="text-lg font-semibold text-ice-strong">{title}</h3>
      <div className="mt-2 max-w-md text-sm leading-relaxed text-ice-soft">{children}</div>
    </div>
  );
}

const linkClass =
  "text-indigo-300 underline decoration-indigo-300/40 underline-offset-2 hover:decoration-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300";

/** No events matched, or a supported location simply has no current listings. */
export function EmptyState({ query }: { query: EventQuery }) {
  const hasFilters = Boolean(
    query.keyword || query.city || query.category || query.startDate || query.endDate,
  );
  const city = findCity(query.city);

  return (
    <StateShell
      title={hasFilters ? "No events match your filters" : "No events found yet"}
      role="status"
    >
      {hasFilters ? (
        <>
          <p>
            Nothing came back for this combination of search, location, category and dates
            {city ? ` in ${city.label}` : ""}.
          </p>
          <p className="mt-3">
            <Link href="/" className={linkClass}>Clear filters</Link> or try a broader search.
          </p>
        </>
      ) : (
        <p>The available sources have no upcoming listings right now. Check back soon.</p>
      )}
    </StateShell>
  );
}

/** Legacy/shared URLs for cities no active provider can answer. */
export function UnsupportedLocationState({ cityId }: { cityId: string }) {
  const city = findCity(cityId);
  return (
    <StateShell title="That location isn’t covered yet" role="status">
      <p>
        {city?.label ?? cityId} has no active source in Event Radar right now. We won’t substitute
        another city’s events.
      </p>
      <p className="mt-3">
        <Link href="/" className={linkClass}>Browse all locations</Link>
      </p>
    </StateShell>
  );
}

/**
 * A safe, expected failure from the events service (providers unreachable,
 * rate limited, or a filter the URL cannot satisfy).
 */
export function FeedErrorState({ error, query }: { error: EventsError; query?: EventQuery }) {
  const isInvalid = error.code === "invalid_query";
  const title = isInvalid ? "That filter combination isn’t valid" : "Couldn’t load events right now";
  const retryHref = query
    ? eventsHref({
        keyword: query.keyword ?? undefined,
        city: query.city ?? undefined,
        category: query.category ?? undefined,
        startDate: query.startDate ?? undefined,
        endDate: query.endDate ?? undefined,
        page: query.page,
      })
    : "/";

  return (
    <StateShell title={title} role="alert">
      <p>{error.message}</p>
      <p className="mt-3">
        {isInvalid ? (
          <Link href="/" className={linkClass}>Reset filters</Link>
        ) : (
          <a href={retryHref} className={linkClass}>Try again</a>
        )}
      </p>
    </StateShell>
  );
}

/** Banner shown when at least one relevant provider failed but others succeeded. */
export function PartialResultsNotice({ sources }: { sources: SourceStatus[] }) {
  const rateLimited = sources.filter((source) => source.state === "rate-limited");
  const failed = sources.filter((source) => source.state === "error");

  const parts: string[] = [];
  if (failed.length > 0) {
    parts.push(`${failed.map((source) => sourceLabel(source.source)).join(" and ")} didn’t respond`);
  }
  if (rateLimited.length > 0) {
    parts.push(
      `${rateLimited.map((source) => sourceLabel(source.source)).join(" and ")} is receiving too many requests`,
    );
  }

  return (
    <p
      role="status"
      className="rounded-xl border-l-2 border-status-warn bg-status-warn/10 px-4 py-3 text-sm text-ice-soft"
    >
      <strong className="font-semibold text-ice-strong">Partial results.</strong> {parts.join("; ")}.
      Some events may be missing — try again shortly.
    </p>
  );
}

/** Exported for tests that assert unsupported ids are not silently accepted. */
export { cityHasCoverage };
