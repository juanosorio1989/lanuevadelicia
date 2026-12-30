import { getTranslations } from "next-intl/server";
import type { Locale } from "@/types/content";
import type { SpecialHoursLabels } from "./SpecialHoursLive";

/** Server side: the raw strings SpecialHoursLive fills in, shared by HoursTable and Footer. */
export async function specialHoursLabels(locale: Locale): Promise<SpecialHoursLabels> {
  const t = await getTranslations({ locale, namespace: "hours" });
  return {
    title: t("specialTitle"),
    open: t.raw("specialOpen") as string,
    closed: t.raw("specialClosed") as string,
    happyHour: t.raw("specialHappyHour") as string,
  };
}
