import { getTranslations } from "next-intl/server";
import { preload } from "react-dom";
import { TrackedLink } from "@/components/layout/TrackedLink";
import { Button } from "@/components/ui/Button";
import { OpenStatus } from "@/components/shared/OpenStatus";
import { restaurant } from "@/data/restaurant";
import { directionsUrl } from "@/lib/links";
import type { Locale } from "@/types/content";
import { HeroWindow } from "./HeroWindow";

export async function Hero({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "home.hero" });
  const cta = await getTranslations({ locale, namespace: "cta" });
  // The town is often the largest paint and CSS would discover it late, so it is fetched with the document.
  preload("/art/town.svg", { as: "image", fetchPriority: "high" });

  // The bottom padding is the town's height up to its second ridge (about 24% of the drawing's width, which is never
  // under 1000px), so all text and the window stay on the sky and the far hills. It has no upper limit, because the
  // drawing has none.
  return (
    <section className="relative isolate overflow-clip bg-linear-to-b from-sky-top to-sky-bottom to-66% pt-6 pb-[max(15.25rem,24.5vw)] md:pt-[clamp(1.8rem,3.4vw,3.4rem)]">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[url(/art/town.svg)] bg-[length:max(100%,1000px)_auto] bg-[position:center_bottom_-1px] bg-no-repeat"
      />
      <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 md:grid-cols-[1fr_1.1fr] md:px-8">
        <div>
          <p className="font-display text-[1.2rem] font-semibold text-green-900">{t("greeting")}</p>
          {/* The English title is half again as long: at the full size it breaks into six short lines beside the window,
              and on phones the late display font would change its line count and shift the page. */}
          <h1 className="mt-2 text-hero max-md:[&:lang(en)]:text-[2.25rem] md:[&:lang(en)]:text-[clamp(2.4rem,4.4vw,4rem)]">{t("title")}</h1>
          <p className="mt-4 max-w-[31rem] md:text-[1.125rem]">{t("lead")}</p>
          <div className="mt-6 hidden flex-wrap gap-3 lg:flex">
            <TrackedLink href={directionsUrl()} event="click_directions" params={{ location: "hero" }} external variant="primary">
              {cta("directions")}
            </TrackedLink>
            <Button href={`/${locale}/menu/`} variant="light">
              {cta("menu")}
            </Button>
          </div>
          <div className="mt-4 flex flex-col gap-1 text-sm font-bold md:text-[0.95rem]">
            {/* The status appears after mount: its line is reserved so nothing below moves. */}
            <div className="min-h-6">
              <OpenStatus locale={locale} tone="light" />
            </div>
            <p>{t("rating", { value: restaurant.rating.value, count: restaurant.rating.displayCount })}</p>
          </div>
        </div>
        <HeroWindow locale={locale} />
      </div>
    </section>
  );
}
