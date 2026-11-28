"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { ChangeEvent } from "react";
import { eventsHref } from "@/lib/events/href";
import { SUPPORTED_CITY_OPTIONS } from "@/lib/events/taxonomy";
import type { EventCategory } from "@/lib/events/types";

/**
 * Header location control. It reads the current URL rather than receiving
 * server props because the header remains part of the static shell; every
 * change writes the same `city` parameter as the hero search and resets paging.
 */
export function HeaderLocationSelector() {
  const router = useRouter();
  const params = useSearchParams();
  const rawCity = params.get("city") ?? "";
  const city = SUPPORTED_CITY_OPTIONS.some((option) => option.id === rawCity) ? rawCity : "";

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextCity = event.target.value || undefined;
    const category = params.get("category");
    router.push(
      eventsHref({
        keyword: params.get("keyword") || undefined,
        city: nextCity,
        category: (category as EventCategory | null) ?? undefined,
        startDate: params.get("startDate") || undefined,
        endDate: params.get("endDate") || undefined,
        page: undefined,
      }),
    );
  }

  return (
    <label className="flex min-h-11 items-center gap-2 rounded-full border border-navy-700 bg-navy-800/80 px-3 text-sm text-ice-soft transition focus-within:border-indigo-300">
      <span className="sr-only">Supported location</span>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4 shrink-0 text-indigo-300">
        <path
          d="M8 14.5s4.5-4.2 4.5-7.7A4.5 4.5 0 0 0 3.5 6.8c0 3.5 4.5 7.7 4.5 7.7Z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <circle cx="8" cy="6.7" r="1.6" stroke="currentColor" strokeWidth="1.3" />
      </svg>
      <select
        value={city}
        onChange={handleChange}
        className="max-w-[132px] cursor-pointer bg-transparent py-1.5 pr-1 text-sm text-ice focus:outline-none"
      >
        {SUPPORTED_CITY_OPTIONS.map((option) => (
          <option key={option.id || "all"} value={option.id} className="bg-navy-800 text-ice">
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
