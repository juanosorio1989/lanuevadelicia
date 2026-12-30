"use client";

import { useSyncExternalStore } from "react";
import { restaurant } from "@/data/restaurant";
import { fill, weekdayName } from "@/lib/format";
import { formatTime, getOpenStatus } from "@/lib/hours";
import type { Locale } from "@/types/content";

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
}
// A string snapshot keeps getSnapshot referentially stable between ticks.
const getSnapshot = () =>
  JSON.stringify(
    getOpenStatus(new Date(), restaurant.hours, undefined, restaurant.closedDates, restaurant.specialHours),
  );
const getServerSnapshot = () => null;

// "dark" is for dark surfaces. "light" is for the sky, the cream page and the hero's far ridge, where no dot color
// alone reaches 3:1: there the dot carries a cream halo, and contrasts with that.
const dotColors = {
  dark: { open: "bg-status-open", "closing-soon": "bg-star", closed: "bg-muted-600" },
  light: { open: "bg-leaf-700", "closing-soon": "bg-terra-700", closed: "bg-muted-600" },
} as const;

/** Open/closed badge in New York time. Renders nothing on the server and in the no-JS view (a cached badge could be wrong). */
export type StatusLabels = {
  open: string;
  closingSoon: string;
  closedToday: string;
  closedTomorrow: string;
  closedDay: string;
};

export function OpenStatusLive({
  locale,
  labels,
  className = "",
  tone = "dark",
}: {
  locale: Locale;
  labels: StatusLabels;
  className?: string;
  tone?: keyof typeof dotColors;
}) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (!snapshot) return null;
  const status = JSON.parse(snapshot) as ReturnType<typeof getOpenStatus>;

  let text: string;
  if (status.state === "open") text = fill(labels.open, { time: formatTime(status.closesAt, locale) });
  else if (status.state === "closing-soon") text = fill(labels.closingSoon, { time: formatTime(status.closesAt, locale) });
  else {
    const time = formatTime(status.opensAt, locale);
    if (status.opensDay === "today") text = fill(labels.closedToday, { time });
    else if (status.opensDay === "tomorrow") text = fill(labels.closedTomorrow, { time });
    else text = fill(labels.closedDay, { time, day: weekdayName(status.opensDay, locale) });
  }

  return (
    <p data-testid="open-status" className={`inline-flex items-center gap-2 ${className}`.trim()}>
      <span aria-hidden="true" className={`inline-block size-2 rounded-full ${dotColors[tone][status.state]}${tone === "light" ? " ring-2 ring-cream-50" : ""}`} />
      {text}
    </p>
  );
}
