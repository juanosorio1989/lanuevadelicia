import { getTranslations } from "next-intl/server";
import { TrackedLink } from "@/components/layout/TrackedLink";
import { restaurant } from "@/data/restaurant";
import { reviewsUrl, writeReviewUrl } from "@/lib/links";
import type { Locale } from "@/types/content";

export async function ReviewsBand({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "home.reviews" });
  const { value, displayCount } = restaurant.rating;
  // The message starts with the rating: the heading sets that number large and the rest beside it.
  const rest = (t.raw("title") as string).replace("{value}", "").replace("{count}", String(displayCount)).trim();
  // The band's buttons sit on blue: both take the cream ring.
  const ring = "focus-visible:outline-cream-50";

  return (
    <section data-testid="reviews-band" aria-labelledby="reviews-title" className="bg-blue-700 py-[clamp(2.2rem,4vw,3.4rem)] text-cream-50">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-10 gap-y-6 px-4 md:px-8">
        {/* One heading: the big number (which stands for the stars, with their accessible name) and the rest of its message. */}
        <h2 id="reviews-title" className="flex items-center gap-4 text-cream-50 md:gap-6">
          <span role="img" aria-label={t("stars", { value })} className="text-[clamp(4rem,9vw,7rem)] leading-[0.85] text-mango-400">
            {value}
          </span>{" "}
          <span className="max-w-[13ch] min-w-0 text-[1.35rem] md:text-2xl">{rest}</span>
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
