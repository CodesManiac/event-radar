import { DateFilters } from "./date-filters";
import { MobileFilterDrawer } from "./mobile-filter-drawer";
import type { EventQuery } from "@/lib/events/types";

export function DiscoveryToolbar({
  query,
  countLabel,
}: {
  query: EventQuery;
  countLabel: string;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 id="upcoming-heading" className="shrink-0 text-lg font-semibold tracking-tight text-ice-strong sm:text-xl">
            Upcoming events
          </h2>
          <p role="status" aria-live="polite" className="truncate text-sm text-ice-soft">
            {countLabel}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <p className="hidden text-sm text-ice-muted sm:block">Soonest first</p>
          <MobileFilterDrawer query={query} />
        </div>
      </div>
      <DateFilters query={query} />
    </div>
  );
}
