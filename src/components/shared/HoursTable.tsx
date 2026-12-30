import { Martini } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { restaurant } from "@/data/restaurant";
import { capitalize, dayRange, formatPrice } from "@/lib/format";
import { formatTime } from "@/lib/hours";
import type { IsoWeekday, Locale } from "@/types/content";
import { specialHoursLabels } from "./special-hours-labels";
import { SpecialHoursLive } from "./SpecialHoursLive";

/** Opening hours from data. The title is the table caption; pass showTitle={false} and labelledBy (the heading's id) where the page has its own heading. Server-rendered, no status badge (see OpenStatus). */
export async function HoursTable({ locale, className = "", showTitle = true, labelledBy, noticeBelowTable = false }: { locale: Locale; className?: string; showTitle?: boolean; labelledBy?: string; noticeBelowTable?: boolean }) {
  const t = await getTranslations({ locale, namespace: "hours" });
  const label = (days: IsoWeekday[]) => capitalize(dayRange(days, locale));
  const cell = "border-b-2 border-sand-100 py-2.5 align-top";
  const head = `${cell} pr-4 text-left font-normal`;
  const value = `${cell} text-right`;
  const notice = <SpecialHoursLive locale={locale} labels={await specialHoursLabels(locale)} />;

  return (
    <div className={className || undefined}>
      {!noticeBelowTable && notice}
      <table className="w-full text-sm sm:text-base" aria-labelledby={labelledBy}>
        {showTitle && (
          <caption className="mb-1 text-left text-xs font-bold uppercase tracking-wider text-muted-600">{t("title")}</caption>
        )}
        <tbody>
          {restaurant.hours.map((h) => (
            <tr key={h.days.join()}>
              <th scope="row" className={head}>
                {label(h.days)}
              </th>
              <td className={`${value} font-bold`}>
                {formatTime(h.open, locale)} – {formatTime(h.close, locale)}
              </td>
            </tr>
          ))}
          <tr>
            <th scope="row" className={head}>
              {t("breakfast")}
            </th>
            <td className={value}>{t("breakfastUntil", { time: formatTime(restaurant.breakfastUntil, locale) })}</td>
          </tr>
        </tbody>
      </table>
      {/* /visit/: next to the hours it corrects, and it moves less than above them when it appears after mount. */}
      {noticeBelowTable && <div className="*:mt-3 *:mb-0">{notice}</div>}
      <div data-testid="happy-hour" className="mt-4 bg-terra-700 px-5 py-4 text-cream-50">
        <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
          <span className="inline-flex items-center gap-2 font-display text-2xl font-extrabold">
            <Martini aria-hidden="true" size={22} />
            {t("happyHour")}
          </span>
          <span className="rounded-full bg-cream-50 px-2.5 py-0.5 text-[0.8125rem] text-terra-700">
            {t("happyHourValue", { price: formatPrice(restaurant.happyHourCocktailPrice) })}
          </span>
        </div>
        <ul className="mt-2 text-sm">
          {restaurant.happyHour.map((hh) => (
            <li key={hh.days.join()}>
              {t("happyHourWindow", {
                days: label(hh.days),
                from: formatTime(hh.from, locale),
                to: formatTime(hh.to, locale),
              })}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
