import { getTranslations } from "next-intl/server";
import { TrackedLink } from "@/components/layout/TrackedLink";
import { restaurant } from "@/data/restaurant";
import { reviewsUrl, writeReviewUrl } from "@/lib/links";
import type { Locale } from "@/types/content";

export async function ReviewsBand({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "home.reviews" });
  const { value, displayCount } = restaurant.rating;
  // The band's buttons sit on blue: both take the cream ring.
  const ring = "focus-visible:outline-cream-50";

  return (
    <section data-testid="reviews-band" aria-labelledby="reviews-title" className="bg-blue-700 py-[clamp(2.2rem,4vw,3.4rem)] text-cream-50">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-10 gap-y-6 px-4 md:px-8">
        {/* The big number stands for the stars, with their accessible name. */}
        <p role="img" aria-label={t("stars", { value })} className="font-display text-[clamp(4rem,9vw,7rem)] leading-[0.85] font-extrabold text-mango-400">
          {value}
        </p>
        <h2 id="reviews-title" className="text-[1.35rem] text-cream-50 md:text-2xl">
          {t("title", { value, count: displayCount })}
        </h2>
        <div className="flex flex-wrap gap-3 lg:ml-auto">
          <TrackedLink href={reviewsUrl()} event="click_reviews" params={{ action: "read" }} external variant="accent" className={ring}>
            {t("read")}
          </TrackedLink>
          <TrackedLink href={writeReviewUrl()} event="click_reviews" params={{ action: "write" }} external variant="light" className={ring}>
            {t("write")}
          </TrackedLink>
        </div>
      </div>
    </section>
  );
}
