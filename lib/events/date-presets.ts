/**
 * Quick date filters expressed through the existing `startDate`/`endDate`
 * query parameters. All calendar arithmetic is done in Africa/Lagos so a
 * server in another zone never changes what "today" means to a user.
 */

import { addDays, todayInAppZone } from "./datetime";
import type { EventQuery } from "./types";

export interface DatePreset {
  id: "all" | "today" | "tomorrow" | "weekend" | "month";
  label: string;
  startDate: string;
  endDate: string;
}

const ALL_DATES: DatePreset = {
  id: "all",
  label: "All dates",
  startDate: "",
  endDate: "",
};

/** `YYYY-MM-DD` for a date in WAT represented as a UTC noon probe. */
function weekdayInAppZone(isoDay: string): number {
  return new Date(`${isoDay}T12:00:00Z`).getUTCDay();
}

function lastDayOfMonth(isoDay: string): string {
  const [year, month] = isoDay.split("-").map(Number);
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

/**
 * Presets in display order. "This weekend" means the coming Saturday–Sunday,
 * or the current Saturday–Sunday when today is already part of that weekend.
 */
export function datePresets(now: Date = new Date()): DatePreset[] {
  const today = todayInAppZone(now);
  const tomorrow = addDays(today, 1);
  const weekday = weekdayInAppZone(today);
  const daysUntilSaturday = (6 - weekday + 7) % 7;
  const saturday = addDays(today, daysUntilSaturday);

  const weekendStart = weekday === 0 ? addDays(today, -1) : saturday;
  const weekendEnd = weekday === 6 ? addDays(today, 1) : weekday === 0 ? today : addDays(saturday, 1);

  const monthStart = `${today.slice(0, 7)}-01`;
  const monthEnd = lastDayOfMonth(today);

  return [
    ALL_DATES,
    { id: "today", label: "Today", startDate: today, endDate: today },
    { id: "tomorrow", label: "Tomorrow", startDate: tomorrow, endDate: tomorrow },
    { id: "weekend", label: "This weekend", startDate: weekendStart, endDate: weekendEnd },
    { id: "month", label: "This month", startDate: monthStart, endDate: monthEnd },
  ];
}

/** Label for the currently applied date range, or null when dates are absent. */
export function activeDatePresetLabel(query: EventQuery, now: Date = new Date()): string | null {
  if (!query.startDate && !query.endDate) return null;
  const match = datePresets(now).find(
    (preset) => preset.startDate === query.startDate && preset.endDate === query.endDate,
  );
  if (match) return match.label;
  if (query.startDate && query.endDate && query.startDate === query.endDate) return query.startDate;
  return `${query.startDate ?? "…"} – ${query.endDate ?? "…"}`;
}
