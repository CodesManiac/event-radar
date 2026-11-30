"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LocationSelector } from "./location-selector";
import { eventsHref } from "@/lib/events/href";
import type { EventQuery } from "@/lib/events/types";

/**
 * Hero search. It remains a plain GET form without JavaScript; with JavaScript
 * it navigates client-side so the current results update without a full reload.
 */
export function DiscoverySearch({ query }: { query: EventQuery }) {
  const router = useRouter();
  const [city, setCity] = useState(query.city ?? "");
  const [syncedCity, setSyncedCity] = useState(query.city ?? "");

  // Keep the form control aligned with URL-driven filters without an effect.
  if (syncedCity !== (query.city ?? "")) {
    setSyncedCity(query.city ?? "");
    setCity(query.city ?? "");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const keyword = String(data.get("keyword") ?? "").trim();
    const city = String(data.get("city") ?? "") || undefined;
    router.push(
      eventsHref({
        keyword: keyword || undefined,
        city,
        category: query.category ?? undefined,
        startDate: query.startDate ?? undefined,
        endDate: query.endDate ?? undefined,
        page: undefined,
      }),
    );
  }

  return (
    <form
      action="/"
      method="get"
      role="search"
      aria-label="Search events"
      onSubmit={handleSubmit}
      className="grid w-full grid-cols-1 gap-2 rounded-xl border border-navy-700 bg-navy-800/90 p-2 shadow-[var(--shadow-card)] transition focus-within:border-indigo-300 sm:flex sm:flex-row sm:items-center"
    >
      <label htmlFor="discover-keyword" className="sr-only">
        Search events
      </label>
      <input
        id="discover-keyword"
        type="search"
        name="keyword"
        defaultValue={query.keyword ?? ""}
        placeholder="Search events, artists, venues…"
        maxLength={100}
        className="min-h-11 w-full min-w-0 rounded-xl bg-transparent px-3 text-sm text-ice-strong placeholder:text-ice-muted focus:outline-none sm:flex-1"
      />

      {/* No-JS fallback: keep filters that are not visible in this form. */}
      {query.category ? <input type="hidden" name="category" value={query.category} /> : null}
      {query.startDate ? <input type="hidden" name="startDate" value={query.startDate} /> : null}
      {query.endDate ? <input type="hidden" name="endDate" value={query.endDate} /> : null}

      <div className="flex min-w-0 gap-2">
        <div className="min-w-0 flex-1 sm:w-44 sm:flex-none">
          <LocationSelector
            id="discover-city"
            name="city"
            value={city}
            onChange={setCity}
            variant="field"
            fallback="form"
            align="start"
          />
        </div>
        <button
          type="submit"
          className="min-h-11 shrink-0 rounded-xl bg-purple px-5 text-sm font-semibold text-ice-strong transition duration-fast hover:bg-purple-bright focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
        >
          Search
        </button>
      </div>
    </form>
  );
}
