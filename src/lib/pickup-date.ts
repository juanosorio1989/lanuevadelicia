// Pickup date rules for catering orders. Pure and zod-free, so the client form can import it without pulling in
// zod (whose JIT probe trips a script-src 'unsafe-eval' CSP violation) and the Pages Function bundles it too.
import { restaurant } from "@/data/restaurant";

export type PickupDateError = "format" | "tooSoon" | "closed" | "tooFar";

const MAX_DAYS_AHEAD = 365;

/** Today's calendar date in the restaurant's time zone, as UTC midnight of that date. */
function restaurantToday(now: Date): Date {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: restaurant.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return new Date(`${part("year")}-${part("month")}-${part("day")}T00:00:00Z`);
}

const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, days: number) => new Date(d.getTime() + days * 86_400_000);

/** The first date a catering order can be picked up: today in New York plus the lead days, "YYYY-MM-DD". */
export function earliestPickupDate(now: Date, leadDays: number = restaurant.cateringLeadDays): string {
  return isoDate(addDays(restaurantToday(now), leadDays));
}

/** The last date a catering order can be picked up: today in New York plus a year, "YYYY-MM-DD". */
export function latestPickupDate(now: Date): string {
  return isoDate(addDays(restaurantToday(now), MAX_DAYS_AHEAD));
}

/** Null when the date is a valid pickup date; otherwise why not. */
export function pickupDateError(date: string, now: Date): PickupDateError | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "format";
  const d = new Date(`${date}T00:00:00Z`);
  // Rejects impossible dates such as 2026-02-30, which Date would roll over.
  if (Number.isNaN(d.getTime()) || isoDate(d) !== date) return "format";
  if (date < earliestPickupDate(now)) return "tooSoon";
  if (date > latestPickupDate(now)) return "tooFar";
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  if (restaurant.closedDates.some((c) => c.month === month && c.day === day)) return "closed";
  return null;
}
