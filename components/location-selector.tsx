"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import { eventsHref } from "@/lib/events/href";
import { SUPPORTED_CITY_OPTIONS } from "@/lib/events/taxonomy";
import type { EventCategory } from "@/lib/events/types";

interface LocationSelectorProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  name?: string;
  id?: string;
  variant?: "field" | "pill";
  /** `form` keeps a native GET control for no-JS; `inert` keeps header SSR quiet. */
  fallback?: "form" | "inert";
  align?: "start" | "end";
  className?: string;
}

const CLOSE_MS = 150;

// React uses the server snapshot during hydration, then switches to the client
// snapshot. That gives us a post-hydration switch without a setState effect or
// a server/client markup mismatch.
const subscribeNoop = () => () => {};
const hydratedSnapshot = () => true;
const serverSnapshot = () => false;

function LocationGlyph({ all, className }: { all: boolean; className?: string }) {
  if (all) {
    return (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" />
        <path
          d="M2 8h12M8 2c1.8 1.7 2.7 3.7 2.7 6S9.8 12.3 8 14M8 2C6.2 3.7 5.3 5.7 5.3 8s.9 4.3 2.7 6"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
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

/**
 * Progressive location selector. Before hydration it renders either a native
 * form control (hero) or a quiet display pill (header). After hydration those
 * are replaced by one accessible listbox; the native control never remains as
 * a second accessible control while JavaScript is available.
 */
export function LocationSelector({
  value,
  onChange,
  label = "Supported location",
  name,
  id,
  variant = "field",
  fallback = "form",
  align = "start",
  className = "",
}: LocationSelectorProps) {
  const mounted = useSyncExternalStore(subscribeNoop, hydratedSnapshot, serverSnapshot);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restoreFocus = useRef(false);
  const generatedId = useId();

  const labelId = `${generatedId}-label`;
  const listId = `${generatedId}-listbox`;
  const optionId = (index: number) => `${generatedId}-option-${index}`;

  const selectedIndex = Math.max(
    0,
    SUPPORTED_CITY_OPTIONS.findIndex((option) => option.id === value),
  );
  const selectedOption = SUPPORTED_CITY_OPTIONS[selectedIndex] ?? SUPPORTED_CITY_OPTIONS[0];
  const [activeIndexState, setActiveIndexState] = useState(selectedIndex);
  const [syncedSelectedIndex, setSyncedSelectedIndex] = useState(selectedIndex);

  // Adjust during render when URL-driven `value` changes instead of in an
  // effect, matching React's recommended prop-synchronisation pattern.
  if (syncedSelectedIndex !== selectedIndex) {
    setSyncedSelectedIndex(selectedIndex);
    setActiveIndexState(selectedIndex);
  }
  const activeIndex = activeIndexState;

  const closeMenu = useCallback((shouldRestoreFocus: boolean) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    restoreFocus.current = shouldRestoreFocus;
    setClosing(true);
    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    closeTimer.current = setTimeout(() => {
      setOpen(false);
      setClosing(false);
      if (restoreFocus.current) triggerRef.current?.focus();
      restoreFocus.current = false;
    }, reducedMotion ? 0 : CLOSE_MS);
  }, []);

  const openMenu = useCallback(
    (index = selectedIndex) => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      setClosing(false);
      setActiveIndexState(index);
      setOpen(true);
    },
    [selectedIndex],
  );

  const commit = useCallback(
    (index: number) => {
      onChange(SUPPORTED_CITY_OPTIONS[index]?.id ?? "");
      closeMenu(true);
    },
    [closeMenu, onChange],
  );

  useEffect(() => {
    if (!open || !mounted) return;
    listRef.current?.focus();
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closeMenu(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [closeMenu, mounted, open]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  const iconSize = "h-4 w-4 shrink-0 text-indigo-300";
  const triggerClass =
    variant === "pill"
      ? "flex min-h-11 items-center gap-2 rounded-full border border-navy-700 bg-navy-800/80 px-3 text-sm text-ice-soft transition duration-fast hover:border-indigo/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
      : "flex min-h-11 w-full items-center gap-2 rounded-xl border border-navy-700 bg-navy px-3 text-left text-sm text-ice transition duration-fast hover:border-indigo/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300";
  const panelAlign =
    variant === "pill" || align === "end" ? "right-0 left-auto" : "left-0 right-auto sm:left-auto sm:right-0";
  const panelWidth = variant === "pill" ? "w-56" : "w-full sm:w-56";

  if (!mounted) {
    if (fallback === "inert") {
      return (
        <span className={`${triggerClass} ${className}`}>
          <LocationGlyph all={!selectedOption.id} className={iconSize} />
          <span className="truncate">{selectedOption.label}</span>
        </span>
      );
    }

    return (
      <div className={className}>
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <select
          id={id}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-11 w-full cursor-pointer rounded-xl border border-navy-700 bg-navy px-3 text-sm text-ice focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
        >
          {SUPPORTED_CITY_OPTIONS.map((option) => (
            <option key={option.id || "all"} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const index =
        event.key === "ArrowUp"
          ? (selectedIndex - 1 + SUPPORTED_CITY_OPTIONS.length) % SUPPORTED_CITY_OPTIONS.length
          : selectedIndex;
      openMenu(index);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      closeMenu(true);
    }
  }

  function handleListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const last = SUPPORTED_CITY_OPTIONS.length - 1;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndexState((index) => (index + 1) % SUPPORTED_CITY_OPTIONS.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndexState((index) => (index - 1 + SUPPORTED_CITY_OPTIONS.length) % SUPPORTED_CITY_OPTIONS.length);
        break;
      case "Home":
        event.preventDefault();
        setActiveIndexState(0);
        break;
      case "End":
        event.preventDefault();
        setActiveIndexState(last);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        commit(activeIndex);
        break;
      case "Escape":
        event.preventDefault();
        closeMenu(true);
        break;
      case "Tab":
        closeMenu(false);
        break;
      default:
        break;
    }
  }

  return (
    <div ref={rootRef} data-location-selector="" className={`relative ${className}`}>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <span id={labelId} className="sr-only">
        {label}
      </span>
      <button
        ref={triggerRef}
        type="button"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? closeMenu(true) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className={triggerClass}
      >
        <LocationGlyph all={!selectedOption.id} className={iconSize} />
        <span className="min-w-0 truncate">{selectedOption.label}</span>
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-ice-muted">
          <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
          aria-activedescendant={optionId(activeIndex)}
          tabIndex={-1}
          onKeyDown={handleListKeyDown}
          className={`absolute top-full z-50 mt-2 max-h-64 overflow-y-auto overscroll-contain rounded-xl border border-navy-700 bg-navy-800 p-1.5 shadow-[var(--shadow-card-hover)] outline-none backdrop-blur-md focus-visible:ring-2 focus-visible:ring-indigo-300/60 ${panelAlign} ${panelWidth} max-w-[calc(100vw-2rem)] ${
            closing ? "location-dropdown-out" : "location-dropdown-in"
          }`}
        >
          {SUPPORTED_CITY_OPTIONS.map((option, index) => {
            const selected = option.id === value;
            const active = index === activeIndex;
            return (
              <li
                key={option.id || "all"}
                id={optionId(index)}
                role="option"
                aria-selected={selected}
                data-active={active ? "true" : undefined}
                onMouseMove={() => setActiveIndexState(index)}
                onClick={() => commit(index)}
                className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors duration-fast ${
                  selected ? "bg-indigo-300/15 text-ice-strong" : "text-ice-soft hover:bg-navy-700/80"
                } ${active ? "bg-purple/20 text-ice-strong ring-1 ring-indigo-300/50" : ""}`}
              >
                <LocationGlyph all={!option.id} className="h-4 w-4 shrink-0 text-indigo-300" />
                <span className="min-w-0 truncate">{option.label}</span>
                {selected ? (
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-indigo-300">
                    <path d="m3.5 8.5 3 3 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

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

  function handleChange(nextCity: string) {
    const category = params.get("category");
    router.push(
      eventsHref({
        keyword: params.get("keyword") || undefined,
        city: nextCity || undefined,
        category: (category as EventCategory | null) ?? undefined,
        startDate: params.get("startDate") || undefined,
        endDate: params.get("endDate") || undefined,
        page: undefined,
      }),
    );
  }

  return (
    <LocationSelector
      value={city}
      onChange={handleChange}
      variant="pill"
      fallback="inert"
      align="end"
    />
  );
}
