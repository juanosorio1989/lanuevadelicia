"use client";

import { useSyncExternalStore } from "react";
import ExportedImage from "next-image-export-optimizer";
import { Button } from "@/components/ui/Button";
import { restaurant } from "@/data/restaurant";
import { specialWeekday } from "@/lib/hours";
import type { Locale } from "@/types/content";

export type SpecialDisplay = {
  day: number;
  dayName: string;
  main: string;
  hasAlternative: boolean;
  price: string;
  flyer: { src: string; width: number; height: number; alt: string };
};

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
}
const getSnapshot = () => specialWeekday(new Date(), restaurant.closedDates, restaurant.specialHours);
const getServerSnapshot = () => null;

/** Static HTML and the no-JS view show a neutral teaser (no dish, no price); the client swaps in today's special in New York time, except on a closed day. */
export type TodayLabels = {
  eyebrowNeutral: string;
  eyebrow: string;
  teaser: string;
  alternative: string;
  all: string;
};

export function TodaySpecialLive({ locale, days, labels }: { locale: Locale; days: SpecialDisplay[]; labels: TodayLabels }) {
  const weekday = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const today = weekday === null ? undefined : days.find((d) => d.day === weekday);

  return (
    <section data-testid="today-special" aria-labelledby="today-title" className="overflow-clip bg-mango-400">
      <div
        className={`mx-auto grid max-w-6xl items-center gap-8 px-4 py-[clamp(2.5rem,5vw,4.5rem)] md:px-8 ${today ? "md:grid-cols-[.8fr_1.2fr] md:gap-[clamp(1.5rem,6vw,5rem)]" : ""}`}
      >
        {today && (
          <div className="rise-in justify-self-center">
            <ExportedImage
              src={today.flyer.src}
              alt={today.flyer.alt}
              width={today.flyer.width}
              height={today.flyer.height}
              sizes="(min-width: 768px) 370px, 80vw"
              className="h-auto w-full max-w-[min(84vw,23rem)] -rotate-3 border-12 border-white shadow-xl"
            />
          </div>
        )}
        <div className="rise-in">
          <p className="font-display text-[1.3rem] font-semibold text-green-900">
            {today ? labels.eyebrow.replace("{day}", today.dayName) : labels.eyebrowNeutral}
          </p>
          <h2 id="today-title" className="mt-2 text-section">
            {today ? today.main : labels.teaser}
          </h2>
          {today && (
            <>
              <p className="mt-2 font-display text-5xl font-extrabold text-green-900">{today.price}</p>
              {today.hasAlternative && <p className="mt-2 text-charcoal-900">{labels.alternative}</p>}
            </>
          )}
          <div className="mt-5">
            <Button href={`/${locale}/specials/`} variant="primary" className="bg-green-900! hover:bg-charcoal-900!">
              {labels.all}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
