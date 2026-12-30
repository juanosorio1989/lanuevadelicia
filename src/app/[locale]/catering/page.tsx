import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CateringContact } from "@/components/catering/CateringContact";
import { CateringForm, type CateringFormStrings } from "@/components/catering/CateringForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { restaurant } from "@/data/restaurant";
import type { Locale } from "@/i18n/routing";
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
  // The form renders only in builds that have the public Turnstile site key; without it the page keeps the contact block.
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  // Cloudflare's always-pass test key must never reach a real deployment.
  if (process.env.CF_PAGES === "1" && siteKey?.startsWith("1x0000000000000000000")) {
    throw new Error("Turnstile test key in a Cloudflare Pages build");
  }
  const tq = await getTranslations({ locale: raw, namespace: "quote" });
  const formKeys = ["name", "phone", "email", "date", "time", "people", "message", "attach", "send", "sending", "success", "error", "dateError", "attachTooMany"] as const;
  const quoteKeys = ["subtotal", "tax", "cash", "card", "toGo"] as const;
  const strings = {
    ...Object.fromEntries(formKeys.map((k) => [k, t.raw(k) as string])),
    ...Object.fromEntries(quoteKeys.map((k) => [k, tq.raw(k) as string])),
  } as CateringFormStrings;

  return (
    <>
      <PageHeader title={t("title")} lead={t("intro")}>
        <p className="mt-2 max-w-2xl font-bold">{t("lead", { days: restaurant.cateringLeadDays })}</p>
      </PageHeader>
      <div className="mx-auto max-w-6xl px-4 pb-10 md:px-8">
        <div className="max-w-3xl">
          <CateringContact label={t("contact")} />
          {siteKey && (
            // The form mounts on the client; the reserved height keeps the footer from jumping (layout shift budget).
            // Without JS the form never appears, so the noscript rule drops the reserved space.
            <div className="catering-slot min-h-[880px]">
              <noscript>
                <style>{".catering-slot{min-height:0}"}</style>
              </noscript>
              <CateringForm siteKey={siteKey} locale={raw as Locale} strings={strings} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
