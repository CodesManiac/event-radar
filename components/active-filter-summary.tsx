import Link from "next/link";
import { activeDatePresetLabel } from "@/lib/events/date-presets";
import { eventsHref } from "@/lib/events/href";
import { categoryLabel, findCity } from "@/lib/events/taxonomy";
import type { EventQuery } from "@/lib/events/types";

/** Active filters are individually removable and always reflected in the URL. */
export function ActiveFilterSummary({ query }: { query: EventQuery }) {
  const chips: Array<{ key: string; label: string; href: string }> = [];

  if (query.keyword) {
    chips.push({
      key: "keyword",
      label: `“${query.keyword}”`,
      href: eventsHref({
        city: query.city ?? undefined,
        category: query.category ?? undefined,
        startDate: query.startDate ?? undefined,
        endDate: query.endDate ?? undefined,
      }),
    });
  }
  if (query.city) {
    chips.push({
      key: "city",
      label: findCity(query.city)?.label ?? query.city,
      href: eventsHref({
        keyword: query.keyword ?? undefined,
        category: query.category ?? undefined,
        startDate: query.startDate ?? undefined,
        endDate: query.endDate ?? undefined,
      }),
    });
  }
  if (query.category) {
    chips.push({
      key: "category",
      label: categoryLabel(query.category),
      href: eventsHref({
        keyword: query.keyword ?? undefined,
        city: query.city ?? undefined,
        startDate: query.startDate ?? undefined,
        endDate: query.endDate ?? undefined,
      }),
    });
  }

  const dateLabel = activeDatePresetLabel(query);
  if (dateLabel) {
    chips.push({
      key: "dates",
      label: dateLabel,
      href: eventsHref({
        keyword: query.keyword ?? undefined,
        city: query.city ?? undefined,
        category: query.category ?? undefined,
      }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm" aria-label="Active filters">
      <span className="text-ice-muted">Active:</span>
      {chips.map((chip) => (
        <Link
          key={chip.key}
          href={chip.href}
          className="flex min-h-9 items-center gap-1.5 rounded-full border border-indigo/50 bg-indigo/15 px-3 text-ice-strong transition hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
        >
          {chip.label}
          <span aria-hidden="true" className="text-ice-soft">×</span>
          <span className="sr-only">Remove {chip.key} filter</span>
        </Link>
      ))}
      <Link
        href="/"
        className="min-h-9 rounded-full px-2 text-indigo-300 underline decoration-indigo-300/40 underline-offset-2 hover:decoration-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
      >
        Clear all
      </Link>
    </div>
  );
}
