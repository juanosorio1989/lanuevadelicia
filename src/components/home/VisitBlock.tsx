import { MapPin, Phone } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { TrackedLink } from "@/components/layout/TrackedLink";
import { PhoneOrder } from "@/components/shared/PhoneOrder";
import { HoursTable } from "@/components/shared/HoursTable";
import { MapEmbed } from "@/components/shared/MapEmbed";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { restaurant } from "@/data/restaurant";
import { directionsUrl, telHref } from "@/lib/links";
import type { Locale } from "@/types/content";

export async function VisitBlock({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "home.visit" });
  const cta = await getTranslations({ locale, namespace: "cta" });

  return (
    <section aria-labelledby="visit-title" className="mx-auto grid max-w-6xl gap-10 px-4 py-[clamp(3rem,6vw,5.5rem)] md:grid-cols-[1.1fr_1fr] md:gap-[clamp(2rem,5vw,4.5rem)] md:px-8">
      {/* No rise-in here: these are controls to aim at, and they should not move. */}
      <div>
        <Eyebrow>{t("eyebrow")}</Eyebrow>
        <h2 id="visit-title" className="mt-1 text-section text-blue-700">
          {restaurant.address.oneLine}
        </h2>
        <HoursTable locale={locale} className="my-5" />
        <div className="flex flex-wrap gap-3">
          <TrackedLink href={directionsUrl()} event="click_directions" params={{ location: "visit" }} external variant="primary">
            <MapPin aria-hidden="true" size={18} />
            {cta("directions")}
          </TrackedLink>
          <TrackedLink href={telHref()} event="click_call" params={{ location: "visit" }} variant="outline">
            <Phone aria-hidden="true" size={18} />
            {cta("call")}
          </TrackedLink>
        </div>
        <PhoneOrder locale={locale} location="visit" className="mt-4" />
        <p className="mt-1 text-sm text-muted-600">{t("events")}</p>
      </div>
      <MapEmbed locale={locale} location="home" />
    </section>
  );
}
