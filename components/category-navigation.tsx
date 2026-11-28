import Link from "next/link";
import { eventsHref } from "@/lib/events/href";
import { FILTERABLE_CATEGORIES } from "@/lib/events/taxonomy";
import type { EventQuery } from "@/lib/events/types";
import { CategoryIcon } from "./category-icon";

/** Horizontal, URL-driven category filter using only canonical categories. */
export function CategoryNavigation({ query }: { query: EventQuery }) {
  const base = {
    keyword: query.keyword ?? undefined,
    city: query.city ?? undefined,
    startDate: query.startDate ?? undefined,
    endDate: query.endDate ?? undefined,
    page: undefined,
  };

  const itemClass = (active: boolean) =>
    [
      "flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full border px-3.5 text-sm transition duration-fast",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300",
      active
        ? "border-purple bg-purple/25 font-medium text-ice-strong"
        : "border-navy-700 bg-navy-800/70 text-ice-soft hover:border-indigo/70 hover:text-ice-strong",
    ].join(" ");

  const iconClass = "h-5 w-5 shrink-0 text-indigo-300";

  return (
    <div className="scroll-fade relative -mx-4 sm:mx-0">
      <nav
        id="categories"
        aria-label="Event categories"
        className="no-scrollbar overflow-x-auto px-4 scroll-smooth sm:px-0"
      >
        <ul className="flex w-max gap-2 py-1 lg:py-2">
          <li>
            <Link href={eventsHref({ ...base, category: undefined })} aria-current={query.category ? undefined : "true"} className={itemClass(!query.category)}>
              <CategoryIcon category="other" className={iconClass} />
              All events
            </Link>
          </li>
          {FILTERABLE_CATEGORIES.map((option) => {
            const active = query.category === option.value;
            return (
              <li key={option.value}>
                <Link
                  href={eventsHref({ ...base, category: option.value })}
                  aria-current={active ? "true" : undefined}
                  className={itemClass(active)}
                >
                  <CategoryIcon category={option.value} className={iconClass} />
                  {option.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
