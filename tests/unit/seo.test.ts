import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import { JsonLd } from "@/components/seo/JsonLd";
import { menuItems } from "@/data/menu";
import { buildMetadata, menuJsonLd, pageUrl, restaurantJsonLd } from "@/lib/seo";

describe("seo", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-30T12:00:00-05:00"), toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());

  it("builds absolute urls with a trailing slash", () => {
    expect(pageUrl("es", "")).toBe("https://lanuevadelicia.com/es/");
    expect(pageUrl("en", "menu")).toBe("https://lanuevadelicia.com/en/menu/");
  });

  it("builds canonical, hreflang and social metadata", () => {
    const m = buildMetadata({ locale: "en", path: "menu", title: "t", description: "d" });
    expect(m.alternates?.canonical).toBe("https://lanuevadelicia.com/en/menu/");
    expect(m.alternates?.languages).toEqual({
      es: "https://lanuevadelicia.com/es/menu/",
      en: "https://lanuevadelicia.com/en/menu/",
      "x-default": "https://lanuevadelicia.com/es/menu/",
    });
    expect(m.openGraph).toMatchObject({ locale: "en_US", url: "https://lanuevadelicia.com/en/menu/" });
    expect(JSON.stringify(m.openGraph)).toContain("https://lanuevadelicia.com/og/home.jpg");
  });

  it("builds Restaurant JSON-LD from facts", () => {
    const r = restaurantJsonLd("es");
    expect(r["@type"]).toBe("Restaurant");
    expect(r).not.toHaveProperty("aggregateRating");
    expect(r).not.toHaveProperty("review");
    expect(r).not.toHaveProperty("geo");
    expect((r.address as { streetAddress: string }).streetAddress).toBe("93-16B 37th Ave");
    expect(r.telephone).toBe("+17186723456");
    expect(r.priceRange).toBe("$$");
    expect(r.servesCuisine).toBe("Colombian");
    expect(r.acceptsReservations).toBe(true);
    const special = (date: string, opens: string, closes: string) => ({
      "@type": "OpeningHoursSpecification", opens, closes, validFrom: date, validThrough: date,
    });
    // January 1, 2027 is both a closed date and a special entry: it appears once.
    expect(r.specialOpeningHoursSpecification).toEqual([
      special("2026-12-31", "09:00", "17:00"),
      special("2027-01-01", "00:00", "00:00"),
      special("2028-01-01", "00:00", "00:00"),
    ]);
    expect(r.hasMenu).toBe("https://lanuevadelicia.com/es/menu/");
    expect(r.openingHoursSpecification).toEqual([
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday"], opens: "09:00", closes: "21:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Friday", "Saturday", "Sunday"], opens: "09:00", closes: "22:00" },
    ]);
  });

  it("drops past special hours from the JSON-LD", () => {
    vi.setSystemTime(new Date("2027-01-02T12:00:00-05:00"));
    const dates = (restaurantJsonLd("en").specialOpeningHoursSpecification as { validFrom: string }[]).map((d) => d.validFrom);
    expect(dates).toEqual(["2028-01-01", "2029-01-01"]);
  });

  it("builds Menu JSON-LD with USD offers and no rating", () => {
    const s = JSON.stringify(menuJsonLd("es"));
    expect(s).toContain('"@type":"Menu"');
    expect(s).toContain('"@type":"MenuSection"');
    expect(s).toContain('"priceCurrency":"USD"');
    expect(s).not.toContain("aggregateRating");
  });

  it("JsonLd escapes a closing script tag in data", () => {
    const html = renderToStaticMarkup(createElement(JsonLd, { data: { name: "x</script><b>" } }));
    const inner = html.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "");
    expect(inner).not.toContain("</script");
    expect(inner).not.toContain("<");
  });

  it("menu JSON-LD gives jugos-naturales two offers", () => {
    const menu = menuJsonLd("es") as { hasMenuSection: { hasMenuItem: { name: string; offers?: { price: string }[] }[] }[] };
    const item = menu.hasMenuSection.flatMap((s) => s.hasMenuItem).find((i) => i.name === menuItems.find((m) => m.id === "jugos-naturales")!.name.es);
    expect(item?.offers?.map((o) => o.price)).toEqual(["7.00", "6.00"]);
  });

  it("sitemap lists 14 pages (gallery hidden) with es/en alternates", () => {
    const entries = sitemap();
    expect(entries).toHaveLength(14);
    expect(entries.some((e) => e.url.includes("/gallery/"))).toBe(false);
    for (const e of entries) {
      expect(e.alternates?.languages).toHaveProperty("es");
      expect(e.alternates?.languages).toHaveProperty("en");
    }
  });
});
