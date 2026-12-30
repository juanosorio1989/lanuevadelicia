"use client";

import { useSyncExternalStore } from "react";
import { restaurant } from "@/data/restaurant";
import { fill, formatDayDate } from "@/lib/format";
import { formatTime, upcomingSpecialHours } from "@/lib/hours";
import type { Locale, SpecialHours } from "@/types/content";

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
}
// A string snapshot keeps getSnapshot referentially stable between ticks.
const getSnapshot = () => JSON.stringify(upcomingSpecialHours(new Date(), restaurant.specialHours));
const getServerSnapshot = () => null;

export type SpecialHoursLabels = { title: string; open: string; closed: string; happyHour: string };

/** Temporary notice for one-off hours, from 7 days before each date. Nothing on the server: the cached page would go stale. */
export function SpecialHoursLive({
  locale,
  labels,
  tone = "light",
}: {
  locale: Locale;
  labels: SpecialHoursLabels;
  /** "dark" is for the footer. */
  tone?: "light" | "dark";
}) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (!snapshot) return null;
  const entries = JSON.parse(snapshot) as SpecialHours[];
  if (entries.length === 0) return null;

  return (
    <div
      data-testid={tone === "dark" ? "special-hours-footer" : "special-hours"}
      className={`mb-3 px-3.5 py-3 text-sm ${
        tone === "dark" ? "rounded-control border border-cream-50 bg-transparent text-cream-50" : "bg-sand-100 text-charcoal-900"
      }`}
    >
      <p className="font-bold">{labels.title}</p>
      <ul>
        {entries.map(({ date, hours, happyHour }) => {
          const day = formatDayDate(date, locale);
          return (
            <li key={date}>
              {hours
                ? fill(labels.open, { date: day, open: formatTime(hours.open, locale), close: formatTime(hours.close, locale) })
                : fill(labels.closed, { date: day })}
              {happyHour && (
                <span className="block">
                  {fill(labels.happyHour, { from: formatTime(happyHour.from, locale), to: formatTime(happyHour.to, locale) })}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
