"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { eventsHref } from "@/lib/events/href";
import { SUPPORTED_CITY_OPTIONS } from "@/lib/events/taxonomy";
import type { EventQuery } from "@/lib/events/types";
import { CustomDateForm } from "./custom-date-form";

/** Mobile-only filter drawer. Every control writes a shareable URL. */
export function MobileFilterDrawer({ query }: { query: EventQuery }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() ?? "";

  // Client-side filter navigation (and browser back/forward) reuses this DOM
  // node, so a native dialog would otherwise stay open with stale controls.
  useEffect(() => {
    if (dialogRef.current?.open) dialogRef.current.close();
  }, [searchKey]);

  const activeCount = [
    query.keyword,
    query.city,
    query.category,
    query.startDate || query.endDate,
  ].filter(Boolean).length;

  const base = {
    keyword: query.keyword ?? undefined,
    category: query.category ?? undefined,
    startDate: query.startDate ?? undefined,
    endDate: query.endDate ?? undefined,
    page: undefined,
  };

  return (
    <>
      {/* With scripting disabled the button cannot open a native dialog. */}
      <noscript
        dangerouslySetInnerHTML={{
          __html: "<style>.js-filter-control{display:none!important}</style>",
        }}
      />

      <div className="js-filter-control sm:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-haspopup="dialog"
        className="flex min-h-11 items-center gap-2 rounded-full border border-navy-700 bg-navy-800 px-4 text-sm text-ice-strong transition hover:border-indigo/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
      >
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
          <path d="M3 5h14M6 10h8M8 15h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        Filters
        {activeCount > 0 ? (
          <span className="rounded-full bg-purple px-1.5 py-0.5 text-[11px] font-semibold text-ice-strong">
            {activeCount}
          </span>
        ) : null}
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Filter events"
        onClose={() => triggerRef.current?.focus()}
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current?.close();
        }}
        className="max-h-[88dvh] w-[min(92vw,420px)] overflow-hidden rounded-2xl border border-navy-700 bg-navy-800 p-0 text-ice shadow-[var(--shadow-card-hover)] backdrop:bg-navy/80 open:flex open:flex-col"
      >
        <div className="flex items-center justify-between border-b border-navy-700 px-5 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
          <h2 className="text-lg font-semibold text-ice-strong">Filters</h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close filters"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-navy-700 text-ice-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <fieldset className="space-y-2">
            <legend className="text-xs font-medium uppercase tracking-wider text-ice-muted">
              Location
            </legend>
            <div className="flex flex-wrap gap-2">
              {SUPPORTED_CITY_OPTIONS.map((option) => {
                const active = (query.city ?? "") === option.id;
                return (
                  <Link
                    key={option.id || "all"}
                    href={eventsHref({ ...base, city: option.id || undefined })}
                    onClick={() => dialogRef.current?.close()}
                    aria-current={active ? "true" : undefined}
                    className={`flex min-h-11 items-center rounded-full border px-3.5 text-sm ${
                      active
                        ? "border-purple bg-purple/25 text-ice-strong"
                        : "border-navy-700 bg-navy text-ice-soft"
                    }`}
                  >
                    {option.label}
                  </Link>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium uppercase tracking-wider text-ice-muted">
              Custom dates
            </legend>
            <CustomDateForm query={query} idPrefix="drawer-dates" />
          </fieldset>
        </div>

        <div className="flex items-center justify-between border-t border-navy-700 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <Link
            href="/"
            onClick={() => dialogRef.current?.close()}
            className="flex min-h-11 items-center rounded-lg px-2 text-sm text-indigo-300 underline underline-offset-2"
          >
            Clear all
          </Link>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 rounded-lg bg-purple px-5 text-sm font-semibold text-ice-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
          >
            Done
          </button>
        </div>
      </dialog>
      </div>
    </>
  );
}
