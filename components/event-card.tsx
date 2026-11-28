import { formatEventBadge, formatEventDate, formatEventDateTime, formatEventTime, formatPriceRange } from "@/lib/format";
import { categoryLabel, sourceLabel } from "@/lib/events/taxonomy";
import type { EventItem } from "@/lib/events/types";
import { CategoryArtwork } from "./category-artwork";
import { EventImage } from "./event-image";

/**
 * Price pill text: the provider's own statement, never an estimate.
 * Order of truth: explicit free flag → known price range → explicit paid flag.
 */
function priceLabel(event: EventItem): string | null {
  if (event.isFree === true) return "Free";
  const range = formatPriceRange(event.priceMin, event.priceMax, event.currency);
  if (range) return range;
  if (event.isFree === false) return "Paid · see source";
  return null;
}

function PinIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3.5 w-3.5 shrink-0">
      <path
        d="M8 14.5s4.5-4.2 4.5-7.7A4.5 4.5 0 0 0 3.5 6.8c0 3.5 4.5 7.7 4.5 7.7Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="6.7" r="1.6" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

/** One normalized event as a card. Null fields simply render nothing extra. */
export function EventCard({ event }: { event: EventItem }) {
  const price = priceLabel(event);
  const location = [event.venue, event.city].filter(Boolean).join(" · ");
  const badge = formatEventBadge(event.startDate, event.timezone);
  const time = event.isDateOnly ? "All day" : formatEventTime(event.startDate, event.timezone);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-navy-700 bg-navy-800 shadow-[var(--shadow-card)] transition duration-base hover:border-purple/60 hover:shadow-[var(--shadow-card-hover)]">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-navy-700">
        {event.imageUrl ? (
          <EventImage url={event.imageUrl} category={event.category} />
        ) : (
          <CategoryArtwork category={event.category} />
        )}
        <span className="absolute left-3 top-3 rounded-full border border-ice/20 bg-navy/85 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-ice-soft backdrop-blur">
          {categoryLabel(event.category)}
        </span>
        {event.isOnline === true && (
          <span className="absolute right-3 top-3 rounded-full border border-indigo/60 bg-indigo/25 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-ice-strong backdrop-blur">
            Online
          </span>
        )}
        <span className="absolute bottom-3 left-3 flex h-12 min-w-12 flex-col items-center justify-center rounded-xl border border-ice/15 bg-navy/90 px-2 text-ice-strong backdrop-blur">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
            {badge.month}
          </span>
          <span className="text-lg font-semibold leading-none">{badge.day}</span>
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        <p className="text-xs font-medium text-indigo-300">
          <time dateTime={event.startDate} className="sr-only">
            {formatEventDateTime(event.startDate, event.timezone)}
          </time>
          <span aria-hidden="true">{time ?? "Date to be confirmed"}</span>
          {event.timezone && time && !event.isDateOnly && (
            <span className="ml-1 text-ice-muted">WAT</span>
          )}
          {event.endDate && (
            <>
              <span aria-hidden="true"> · </span>
              <span aria-hidden="true">ends {formatEventDate(event.endDate, event.timezone)}</span>
            </>
          )}
        </p>

        <h3 className="text-base font-semibold leading-snug text-ice-strong">
          <a
            href={event.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm transition hover:text-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
          >
            {event.title}
            <span className="sr-only"> — open the event page at {sourceLabel(event.source)} in a new tab</span>
          </a>
        </h3>

        {event.description && (
          <p className="line-clamp-2 text-sm leading-relaxed text-ice-soft">{event.description}</p>
        )}

        {location && (
          <p className="flex items-center gap-1.5 text-sm text-ice-soft">
            <PinIcon />
            <span className="truncate">{location}</span>
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-navy-700/70 pt-3">
          <div className="flex min-h-7 items-center gap-2">
            {price ? (
              <span className="rounded-full border border-purple/45 bg-purple/15 px-2.5 py-1 text-xs font-semibold text-ice-strong">
                {price}
              </span>
            ) : null}
          </div>
          <span className="text-[11px] uppercase tracking-wider text-ice-muted">
            via {sourceLabel(event.source)}
          </span>
        </div>
      </div>
    </article>
  );
}
