import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { fontVariables } from "@/lib/fonts";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { Chambrana } from "@/components/layout/Chambrana";
import { FocusReveal } from "@/components/layout/FocusReveal";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileActionBar } from "@/components/layout/MobileActionBar";
import { QuotePanelHost } from "@/components/quote/QuotePanelHost";
import { SkipLink } from "@/components/layout/SkipLink";

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const tq = await getTranslations("quote");
  const raw = (k: string) => tq.raw(k) as string;
  const panelKeys = ["title", "countOne", "countOther", "close", "increase", "decrease", "remove", "removeLine", "removeAll", "toGo", "subtotal", "tax", "cash", "card", "cocktails", "notOrder", "appPrices", "call", "catering", "empty", "seeMenu"] as const;
  const panelStrings = Object.fromEntries(panelKeys.map((k) => [k, raw(k)])) as Record<(typeof panelKeys)[number], string>;

  return (
    <html lang={locale} className={fontVariables}>
      <body className="pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <SkipLink />
        <Header />
        <Chambrana />
        <main id="main" tabIndex={-1} className="focus:outline-none">
          {children}
        </main>
        <Footer />
        <MobileActionBar />
        <FocusReveal />
        <QuotePanelHost strings={panelStrings} locale={locale} />
        <GoogleAnalytics />
      </body>
    </html>
  );
}
