import { getTranslations } from "next-intl/server";
import { DishActions } from "@/components/dish/DishActions";
import { DishDialog } from "@/components/dish/DishDialog";
import { DishCard } from "@/components/shared/DishCard";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { QuoteAddHost } from "@/components/quote/QuoteAddHost";
import { menuItems } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import { toDishDisplay } from "@/lib/dish";
import { formatTime } from "@/lib/hours";
import { sectionColor } from "@/lib/palette";
import { getPhoto } from "@/lib/photo";
import { isAddable, toAddable } from "@/lib/quote-display";
import type { Locale } from "@/types/content";

export async function Favorites({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "home.favorites" });
  const td = await getTranslations({ locale, namespace: "dish" });
  const tq = await getTranslations({ locale, namespace: "quote" });
  const addAria = tq.raw("addAria") as string;
  const featured = menuItems
    .filter((i) => i.featured && i.image)
    .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));

  // Short lines the spec gives for two dishes; the rest use the menu description.
  const notes: Record<string, string> = {
    "calentado-con-chuleta-y-huevos-al-gusto": t("breakfastUntil", { time: formatTime(restaurant.breakfastUntil, locale) }),
    "picada-doble": t("toShare"),
  };

  return (
    <section aria-labelledby="favorites-title" className="mx-auto max-w-6xl px-4 py-[clamp(3rem,6vw,5.5rem)] md:px-8">
      <div className="rise-in mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <Eyebrow>{t("eyebrow")}</Eyebrow>
          <h2 id="favorites-title" className="mt-1 max-w-[16ch] text-section text-terra-700">
            {t("title")}
          </h2>
        </div>
        <Button href={`/${locale}/menu/`} variant="primary" className="bg-green-900! hover:bg-terra-700!">
          {t("all")}
        </Button>
      </div>
      {/* A street of four houses under one roof: a sideways scroll on phones, two by two, then four across. */}
      {/* The cards would paint over the list's own ring, so the wrapper draws it above them: white inside green. */}
      <div className="rise-in relative -mx-4 after:pointer-events-none after:absolute after:inset-0 after:z-20 md:mx-0 has-[#favorites:focus-visible]:after:shadow-[inset_0_0_0_3px_var(--color-green-900)] has-[#favorites:focus-visible]:after:outline-[3px] has-[#favorites:focus-visible]:after:-outline-offset-6 has-[#favorites:focus-visible]:after:outline-white has-[#favorites:focus-visible]:after:outline-solid has-[#favorites:focus-visible]:after:content-['']">
        <ul
          id="favorites"
          tabIndex={0}
          aria-label={t("listLabel")}
          className="flex snap-x overflow-x-auto px-4 pb-2 focus-visible:outline-none md:grid md:grid-cols-2 md:gap-y-9 md:overflow-visible md:px-0 min-[68.75rem]:grid-cols-4"
        >
          {featured.map((item, index) => (
            <li
              key={item.id}
              className="relative w-[max(78%,16rem)] shrink-0 snap-center pt-[26px] before:absolute before:inset-x-[-6px] before:top-0 before:h-[26px] before:rounded-t-[5px] before:bg-[repeating-linear-gradient(90deg,color-mix(in_srgb,var(--color-terra-700)_65%,var(--color-brown-800))_0_15px,var(--color-brown-800)_15px_20px)] before:content-[''] md:w-auto"
            >
              <DishCard
                item={item}
                photo={getPhoto(item.image!)}
                locale={locale}
                note={notes[item.id]}
                colors={sectionColor(index)}
                sizes="(min-width: 1100px) 25vw, (min-width: 768px) 50vw, 62vw"
                openLabel={td.raw("open") as string}
                addLabels={{ add: tq("add"), addAria, increase: tq.raw("increase") as string, decrease: tq.raw("decrease") as string }}
              />
            </li>
          ))}
        </ul>
      </div>
      <DishDialog dishes={featured.map((i) => toDishDisplay(i, locale))} closeLabel={td("close")} actions={<DishActions locale={locale} />} addLabel={tq("add")} addAria={addAria} increase={tq.raw("increase") as string} decrease={tq.raw("decrease") as string} inQuote={tq.raw("inQuote") as string} />
      <QuoteAddHost
        items={featured.filter(isAddable).map((i) => toAddable(i, locale))}
        strings={{ add: tq("add"), added: tq.raw("added") as string, removed: tq.raw("removed") as string, inQuote: tq.raw("inQuote") as string, choose: tq("choose"), size: tq("size"), flavor: tq("flavor"), cancel: tq("cancel") }}
      />
    </section>
  );
}
