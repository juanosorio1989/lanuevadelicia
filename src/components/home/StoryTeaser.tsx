import { Leaf } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Img } from "@/components/ui/Img";
import { getPhoto } from "@/lib/photo";
import type { Locale } from "@/types/content";

export async function StoryTeaser({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "home.story" });
  const photo = getPhoto("restaurant/fachada-noche");

  return (
    <section aria-labelledby="story-title" className="relative isolate overflow-clip bg-green-900 text-cream-50">
      <div
        aria-hidden="true"
        className="absolute -bottom-16 -left-10 -z-10 aspect-[560/420] w-[35rem] bg-[url(/art/coffee.svg)] bg-contain bg-no-repeat opacity-20"
      />
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-[clamp(3.5rem,7vw,6.5rem)] md:grid-cols-[1.15fr_.85fr] md:gap-[clamp(2rem,6vw,5.5rem)] md:px-8">
        <div className="rise-in">
          <Eyebrow color="text-mango-400">{t("eyebrow")}</Eyebrow>
          <h2 id="story-title" className="mt-1 text-section text-mango-400">
            {t("title")}
          </h2>
          <p className="mt-5 max-w-[36rem] text-[1.125rem]">{t("body")}</p>
          <p className="mt-5 flex items-center gap-2 font-display text-[1.3rem] font-semibold">
            <Leaf aria-hidden="true" size={20} />
            {t("roots")}
          </p>
        </div>
        {/* Uncropped storefront in a white and mango frame. */}
        <div className="rise-in">
          <Img photo={photo} locale={locale} sizes="(min-width: 768px) 42vw, 92vw" className="h-auto w-full border-10 border-white outline-7 outline-mango-400 outline-solid md:border-14" />
        </div>
      </div>
    </section>
  );
}
