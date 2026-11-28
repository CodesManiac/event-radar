/**
 * Shared "still upcoming" rule for every provider.
 *
 * A listing remains usable while either its start day or its valid end day is
 * today or later. A missing/invalid end date never extends an expired event,
 * and date-only starts are compared by calendar day rather than clock time.
 */

import { dayOf, isValidIsoDay, todayInAppZone } from "./datetime";
import type { EventItem } from "./types";

export function eventIsUpcoming(event: EventItem, now: Date = new Date()): boolean {
  const today = todayInAppZone(now);
  const startDay = dayOf(event.startDate);
  if (!isValidIsoDay(startDay)) return false;
  if (startDay >= today) return true;

  if (!event.endDate) return false;
  const endDay = dayOf(event.endDate);
  return isValidIsoDay(endDay) && endDay >= today;
}
