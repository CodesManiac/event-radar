import { todayInAppZone } from "@/lib/events/datetime";
import type { EventQuery } from "@/lib/events/types";

/** Native GET form for a custom date range; works with or without JavaScript. */
export function CustomDateForm({ query, idPrefix }: { query: EventQuery; idPrefix: string }) {
  return (
    <form action="/" method="get" className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <input type="hidden" name="keyword" value={query.keyword ?? ""} />
      <input type="hidden" name="city" value={query.city ?? ""} />
      <input type="hidden" name="category" value={query.category ?? ""} />
      <div className="flex flex-col gap-1">
        <label htmlFor={`${idPrefix}-start`} className="text-xs text-ice-soft">
          From
        </label>
        <input
          id={`${idPrefix}-start`}
          type="date"
          name="startDate"
          defaultValue={query.startDate ?? ""}
          min={todayInAppZone()}
          className="min-h-11 rounded-lg border border-navy-700 bg-navy px-3 text-sm text-ice focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${idPrefix}-end`} className="text-xs text-ice-soft">
          To
        </label>
        <input
          id={`${idPrefix}-end`}
          type="date"
          name="endDate"
          defaultValue={query.endDate ?? ""}
          min={todayInAppZone()}
          className="min-h-11 rounded-lg border border-navy-700 bg-navy px-3 text-sm text-ice focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
        />
      </div>
      <button
        type="submit"
        className="min-h-11 rounded-lg bg-indigo px-4 text-sm font-medium text-navy transition hover:bg-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
      >
        Apply dates
      </button>
    </form>
  );
}
