import type { CSSProperties } from "react";
import { Img } from "@/components/ui/Img";
import { sectionColor } from "@/lib/palette";
import type { Locale, Photo } from "@/types/content";

export type SpecialCardProps = {
  day: number;
  dayName: string;
  main: string;
  alternative?: string;
  price: string;
  flyer: Photo;
  locale: Locale;
  labels: { today: string; alternative: string; alternativeNote: string };
};

/**
 * One weekday, framed in its section color. Server-rendered; TodayHighlighter (client) adds aria-current and unhides
 * the badge in New York time. Today's card is mango, where all text is green or charcoal.
 */
export function SpecialDayCard({
  day,
  dayName,
  main,
  alternative,
  price,
  flyer,
  locale,
  labels,
}: SpecialCardProps) {
  const colors = sectionColor(day - 1);
  return (
    <section
      id={`day-${day}`}
      aria-labelledby={`day-${day}-title`}
      style={{ "--c": colors.main, "--t": colors.trim } as CSSProperties}
      className="group scroll-mt-20 grid items-start gap-4 border border-sand-100 bg-white p-4 aria-[current=date]:border-green-900 aria-[current=date]:bg-mango-400 md:grid-cols-[13.75rem_1fr] md:gap-6 md:p-5"
    >
      <Img
        photo={flyer}
        locale={locale}
        sizes="(min-width: 768px) 220px, calc(60vw - 57px)"
        className="mx-auto mt-1 w-[60%] max-w-[15rem] border-[9px] border-(--c) outline-3 outline-(--t) outline-solid group-aria-[current=date]:border-white group-aria-[current=date]:outline-green-900 md:w-full"
      />
      <div>
        <h2
          id={`day-${day}-title`}
          className="text-[1.375rem] text-(--c) group-aria-[current=date]:text-green-900 md:text-[1.75rem]"
        >
          {dayName}{" "}
          <span
            data-today-badge
            hidden
            className="ml-1 rounded-full bg-white px-3 py-1 align-middle font-sans text-sm font-bold tracking-normal text-green-900"
          >
            {labels.today}
          </span>
        </h2>
        <p className="mt-2 text-lg font-bold text-charcoal-900">{main}</p>
        <p className="mt-1 font-display text-2xl font-extrabold text-terra-700 group-aria-[current=date]:text-green-900">{price}</p>
        {alternative && (
          <div className="mt-3 border-t border-sand-100 pt-3 group-aria-[current=date]:border-green-900/30">
            <p className="text-sm font-bold text-green-900">{labels.alternative}</p>
            <p
              data-testid="alt-dish"
              className="mt-1 text-base text-charcoal-900"
            >
              {alternative}
            </p>
            <p className="mt-1 text-sm text-muted-600 group-aria-[current=date]:text-charcoal-900">
              {labels.alternativeNote}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
