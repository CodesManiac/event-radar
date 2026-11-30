/**
 * Presentation helpers for event data: dates and prices.
 *
 * Pure functions shared by server-rendered cards and any client UI. All
 * formatting is explicit (time zone, currency, locale) so output is stable in
 * tests and consistent for Nigerian users.
 */

import { isSupportedCurrency } from "./events/price";

/** Fallback zone when a provider does not expose one (PRD: WAT). */
export const FALLBACK_TIME_ZONE = "Africa/Lagos";

/**
 * Formats an ISO 8601 instant for display, e.g. "Tue, 3 Nov 2026, 10:00".
 * Unknown time zones degrade to the fallback, never to a thrown error.
 */
export function formatEventDateTime(iso: string, timeZone?: string | null): string {
  const date = new Date(iso);
  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  };

  try {
    return new Intl.DateTimeFormat("en-NG", { ...options, timeZone: timeZone ?? FALLBACK_TIME_ZONE })
      .format(date);
  } catch {
    try {
      return new Intl.DateTimeFormat("en-NG", options).format(date);
    } catch {
      return iso;
    }
  }
}

/** Date-only rendering (used for end dates), e.g. "Fri, 6 Nov 2026". */
export function formatEventDate(iso: string, timeZone?: string | null): string {
  const date = new Date(iso);
  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  };

  try {
    return new Intl.DateTimeFormat("en-NG", { ...options, timeZone: timeZone ?? FALLBACK_TIME_ZONE })
      .format(date);
  } catch {
    return new Intl.DateTimeFormat("en-NG", options).format(date);
  }
}

/** Large day/month badge for event cards, e.g. `{ month: "Nov", day: "03" }`. */
export function formatEventBadge(
  iso: string,
  timeZone?: string | null,
): { month: string; day: string } {
  const date = new Date(iso);
  const zone = timeZone ?? FALLBACK_TIME_ZONE;
  try {
    const month = new Intl.DateTimeFormat("en-NG", { month: "short", timeZone: zone }).format(date);
    const day = new Intl.DateTimeFormat("en-NG", { day: "2-digit", timeZone: zone }).format(date);
    return { month: month.toUpperCase(), day };
  } catch {
    return { month: "—", day: "—" };
  }
}

/** Clock time only, or null for a date-only event whose time is unknown. */
export function formatEventTime(iso: string, timeZone?: string | null): string | null {
  const date = new Date(iso);
  const zone = timeZone ?? FALLBACK_TIME_ZONE;
  try {
    return new Intl.DateTimeFormat("en-NG", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: zone,
    }).format(date);
  } catch {
    return null;
  }
}

function formatAmount(amount: number, currency: string): string {
  // The caller validates the code first; never silently assume a currency.
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Formats a price range from major units. Returns null when no price is
 * known, so callers can fall back to the provider's free/paid statement.
 */
export function formatPriceRange(
  min: number | null,
  max: number | null,
  currency: string | null,
): string | null {
  if (min === null || !isSupportedCurrency(currency)) return null;
  if (max !== null && max > min) {
    return `${formatAmount(min, currency)} – ${formatAmount(max, currency)}`;
  }
  return formatAmount(min, currency);
}
