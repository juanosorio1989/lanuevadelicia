"use client";

import { useEffect, useSyncExternalStore } from "react";
import { restaurant } from "@/data/restaurant";
import { specialWeekday } from "@/lib/hours";

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
}
const getSnapshot = () => specialWeekday(new Date(), restaurant.closedDates, restaurant.specialHours);
const getServerSnapshot = () => null;

/** Renders nothing. After hydration it marks today's card (New York time) and, with no hash, scrolls to it once. On a closed day it does neither. */
export function TodayHighlighter() {
  const weekday = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  // null (closed day, or still hydrating) unmarks every card.
  useEffect(() => {
    const cards = document.querySelectorAll<HTMLElement>(
      "[id^='day-'][aria-labelledby]",
    );
    cards.forEach((card) => {
      const isToday = card.id === `day-${weekday}`;
      if (isToday) card.setAttribute("aria-current", "date");
      else card.removeAttribute("aria-current");
      const badge = card.querySelector<HTMLElement>("[data-today-badge]");
      if (badge) badge.hidden = !isToday;
    });
  }, [weekday]);

  // Only the first load, so later weekday changes never move the page. It reads the clock itself: during hydration
  // `weekday` is still the server's null.
  useEffect(() => {
    const today = getSnapshot();
    if (today === null || window.location.hash) return;
    document.getElementById(`day-${today}`)?.scrollIntoView({ block: "start" });
  }, []);

  return null;
}
