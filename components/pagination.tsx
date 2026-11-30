import Link from "next/link";
import { eventsHref } from "@/lib/events/href";
import type { EventQuery, EventsPage } from "@/lib/events/types";

/**
 * Prev/Next paging over the feed. Availability comes from the service's
 * `page`/`hasMore`, which never promise an empty or unreachable page.
 */
export function Pagination({ query, page }: { query: EventQuery; page: EventsPage }) {
  const base = {
    keyword: query.keyword ?? undefined,
    city: query.city ?? undefined,
    category: query.category ?? undefined,
    startDate: query.startDate ?? undefined,
    endDate: query.endDate ?? undefined,
    size: query.size,
  };
  const previous = page.page > 1 ? eventsHref({ ...base, page: page.page - 1 }) : null;
  const next = page.hasMore ? eventsHref({ ...base, page: page.page + 1 }) : null;

  const controlClass =
    "flex min-h-11 items-center rounded-lg border border-navy-700 bg-navy-800 px-4 text-sm text-ice-soft transition hover:border-indigo/70 hover:text-ice-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300";
  const disabledClass = `${controlClass} pointer-events-none opacity-40`;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4 pt-2">
      {previous ? (
        <Link rel="prev" href={previous} className={controlClass}>
          ← Previous
        </Link>
      ) : (
        <span aria-disabled="true" className={disabledClass}>← Previous</span>
      )}

      <p role="status" aria-live="polite" className="text-sm text-ice-soft">
        Page {page.page}
        <span className="sr-only"> of the available results</span>
      </p>

      {next ? (
        <Link rel="next" href={next} className={controlClass}>Next →</Link>
      ) : (
        <span aria-disabled="true" className={disabledClass}>Next →</span>
      )}
    </nav>
  );
}
