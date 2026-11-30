import Link from "next/link";
import { datePresets } from "@/lib/events/date-presets";
import { eventsHref } from "@/lib/events/href";
import type { EventQuery } from "@/lib/events/types";
import { CustomDateForm } from "./custom-date-form";

const chipClass =
  "flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-sm transition duration-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300";

/** Quick date presets plus a native custom-range form. All values are WAT days. */
export function DateFilters({ query }: { query: EventQuery }) {
  const presets = datePresets();
  const hasDates = Boolean(query.startDate || query.endDate);
  const customActive = hasDates && !presets.some(
    (preset) =>
      preset.id !== "all" &&
      preset.startDate === query.startDate &&
      preset.endDate === query.endDate,
  );

  const base = {
    keyword: query.keyword ?? undefined,
    city: query.city ?? undefined,
    category: query.category ?? undefined,
    page: undefined,
  };

  return (
    <div className="space-y-2">
      <div className="scroll-fade relative">
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 pr-8">
        {presets.map((preset) => {
          const active =
            preset.id === "all"
              ? !hasDates
              : preset.startDate === query.startDate && preset.endDate === query.endDate;
          const href = eventsHref({
            ...base,
            startDate: preset.startDate || undefined,
            endDate: preset.endDate || undefined,
          });
          return (
            <Link
              key={preset.id}
              href={href}
              aria-current={active ? "true" : undefined}
              className={`${chipClass} ${
                active
                  ? "border-indigo bg-indigo/20 font-medium text-ice-strong"
                  : "border-navy-700 bg-navy-800/60 text-ice-soft hover:border-indigo/60 hover:text-ice-strong"
              }`}
            >
              {preset.label}
            </Link>
          );
        })}
        <details className="group hidden shrink-0 sm:block">
          <summary
            className={`${chipClass} cursor-pointer list-none ${
              customActive
                ? "border-indigo bg-indigo/20 font-medium text-ice-strong"
                : "border-navy-700 bg-navy-800/60 text-ice-soft hover:border-indigo/60 hover:text-ice-strong"
            }`}
          >
            Custom dates
          </summary>
          <div className="absolute left-4 right-4 z-30 mt-2 rounded-xl border border-navy-700 bg-navy-800 p-4 shadow-[var(--shadow-card-hover)] sm:left-auto sm:right-0 sm:w-auto">
            <CustomDateForm query={query} idPrefix="toolbar-dates" />
          </div>
        </details>
      </div>
      </div>
      <div className="sm:hidden">
        {customActive ? <p className="text-xs text-indigo-300">Custom date range active</p> : null}
      </div>

      {/* Without JavaScript the drawer cannot open, so expose the same native
          GET form as a visible mobile control. */}
      <noscript>
        <div className="rounded-xl border border-navy-700 bg-navy-800/80 p-3 sm:hidden">
          <p className="mb-2 text-xs text-ice-soft">Custom dates</p>
          <CustomDateForm query={query} idPrefix="nojs-dates" />
        </div>
      </noscript>
    </div>
  );
}
