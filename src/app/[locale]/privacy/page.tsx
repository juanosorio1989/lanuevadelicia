import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { restaurant } from "@/data/restaurant";
import type { Locale } from "@/types/content";

// COPY-REVIEW: the whole privacy text is Claude's draft; the owner should confirm it.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = raw as "es" | "en";
  const t = await getTranslations({ locale, namespace: "meta.privacy" });
  return buildMetadata({ locale, path: "privacy", title: t("title"), description: t("description") });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  setRequestLocale(raw);
  const locale = raw as Locale;
  const t = await getTranslations({ locale, namespace: "privacy" });
  const sections = [
    ["analyticsTitle", "analytics"],
    ["whyTitle", "why"],
    ["adsTitle", "ads"],
    ["cartTitle", "cart"],
  ] as const;

  const emailLink = {
    email: () => (
      <a href={`mailto:${restaurant.email}`} className="font-bold text-green-900 underline underline-offset-4">
        {restaurant.email}
      </a>
    ),
  };

  return (
    <>
      <PageHeader title={t("title")} lead={t("lead")} />
      <div className="mx-auto max-w-6xl px-4 pt-2 pb-12 md:px-8">
        <div className="max-w-3xl">
          {sections.map(([title, body]) => (
            <section key={title} className="mt-6">
              <h2 className="text-xl">{t(title)}</h2>
              <p className="mt-1">{t(body)}</p>
            </section>
          ))}
          <section className="mt-6">
            <h2 className="text-xl">{t("formTitle")}</h2>
            <p className="mt-1">{t.rich("form", emailLink)}</p>
          </section>
          <section className="mt-6">
            <h2 className="text-xl">{t("contactTitle")}</h2>
            <p className="mt-1">
              {t.rich("contact", {
                email: () => (
                  <a href={`mailto:${restaurant.email}`} className="font-bold text-green-900 underline underline-offset-4">
                    {restaurant.email}
                  </a>
                ),
              })}
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
