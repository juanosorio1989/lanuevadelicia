import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { Leaf, MapPin } from "lucide-react";
import type { CSSProperties } from "react";
import { preload } from "react-dom";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Chambrana } from "@/components/layout/Chambrana";
import { PageHeader } from "@/components/layout/PageHeader";
import { TrackedLink } from "@/components/layout/TrackedLink";
import { Button } from "@/components/ui/Button";
import { Img } from "@/components/ui/Img";
import { directionsUrl } from "@/lib/links";
import { sectionColor } from "@/lib/palette";
import { getPhoto } from "@/lib/photo";
import type { Locale } from "@/types/content";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = raw as "es" | "en";
  const t = await getTranslations({ locale, namespace: "meta.story" });
  return buildMetadata({ locale, path: "our-story", title: t("title"), description: t("description") });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  setRequestLocale(raw);
  const locale = raw as Locale;
  const t = await getTranslations({ locale, namespace: "story" });
  const s = await getTranslations({ locale, namespace: "home.story" });
  const cta = await getTranslations({ locale, namespace: "cta" });
  const photo = getPhoto("restaurant/fachada-noche");
  const expect = [0, 1, 2].map((i) => ({ title: t(`expect.${i}.title`), body: t(`expect.${i}.body`) }));

  // The town is the largest paint under the header and CSS would discover it late.
  preload("/art/town.svg", { as: "image", fetchPriority: "high" });

  return (
    <>
      <PageHeader eyebrow={t("title")} title={s("title")} />
      {/* A balcony rail parts the header's hills from the town below them. */}
      <Chambrana />
      <div aria-hidden="true" className="town-band" />

      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-[clamp(3rem,6vw,5.5rem)] md:grid-cols-2 md:gap-[clamp(2rem,6vw,5.5rem)] md:px-8">
        <div>
          <p className="text-[1.125rem]">{s("body")}</p>
          <p className="mt-5 flex items-center gap-2 font-display text-[1.3rem] font-semibold text-green-900">
            <Leaf aria-hidden="true" size={20} />
            {s("roots")}
          </p>
        </div>
        <Img photo={photo} locale={locale} sizes="(min-width: 768px) 42vw, 92vw" className="h-auto w-full border-10 border-white outline-7 outline-mango-400 outline-solid md:border-14" />
      </div>

      <section aria-labelledby="expect-title" className="overflow-clip bg-sand-100">
        <div className="mx-auto max-w-6xl px-4 py-[clamp(3rem,6vw,5.5rem)] md:px-8">
          <h2 id="expect-title" className="text-section text-terra-700">
            {t("expectTitle")}
          </h2>
          {/* Three house fronts, like the home favorites. */}
          <ul className="rise-in mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
            {expect.map((item, index) => {
              const colors = sectionColor(index);
              return (
                <li key={item.title} style={{ "--c": colors.main, "--t": colors.trim } as CSSProperties} className="house-roof flex flex-col">
                  <div className="flex-1 border-x border-sand-100 bg-white px-5 py-5">
                    <h3 className="text-[1.375rem] text-(--c)">{item.title}</h3>
                    <p className="mt-2 text-muted-600">{item.body}</p>
                  </div>
                  <div aria-hidden="true" className="h-10 border-t-[9px] border-(--t) bg-(--c)" />
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="story-cta" className="bg-green-900 text-cream-50">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-[clamp(3rem,6vw,5.5rem)] text-center md:px-8">
          <h2 id="story-cta" className="text-section text-mango-400">
            {t("ctaTitle")}
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            {/* The primary button's own ring is green, invisible on this band. */}
            <TrackedLink href={directionsUrl()} event="click_directions" params={{ location: "story" }} external variant="primary" className="focus-visible:outline-cream-50">
              <MapPin aria-hidden="true" size={18} />
              {cta("directions")}
            </TrackedLink>
            <Button href={`/${locale}/menu/`} variant="on-dark">
              {cta("menu")}
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
