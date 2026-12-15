import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CateringContact } from "@/components/catering/CateringContact";
import { restaurant } from "@/data/restaurant";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = raw as "es" | "en";
  const t = await getTranslations({ locale, namespace: "meta.catering" });
  return buildMetadata({ locale, path: "catering", title: t("title"), description: t("description") });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  setRequestLocale(raw);
  const t = await getTranslations({ locale: raw, namespace: "catering" });
  // The form slot (`NEXT_PUBLIC_TURNSTILE_SITE_KEY` set at build time) is added in a later task.

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-10 md:px-8 md:pt-8">
      <h1 className="text-[1.75rem] md:text-4xl">{t("title")}</h1>
      <p className="mt-3 text-lg">{t("intro")}</p>
      <p className="mt-2 font-bold">{t("lead", { days: restaurant.cateringLeadDays })}</p>
      <CateringContact label={t("contact")} />
    </div>
  );
}
