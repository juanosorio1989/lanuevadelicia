import { describe, expect, it } from "vitest";
import { menuItems } from "@/data/menu";
import { isTrackableSearchTerm, matchesSearch, normalizeSearch, searchText } from "@/lib/search";
import type { Locale } from "@/types/content";

describe("normalizeSearch", () => {
  it("drops accents, punctuation and case", () => {
    expect(normalizeSearch("Fríjoles, ¡Mañana!")).toBe("frijoles manana");
    expect(normalizeSearch("  JUGO   de  Maracuyá ")).toBe("jugo de maracuya");
  });
});

describe("matchesSearch", () => {
  it("requires every token, ignoring accents and order", () => {
    expect(matchesSearch("cazuela de frijoles con pezuna", "PEZUÑA frijol")).toBe(true);
    expect(matchesSearch("jugo de mora", "jugo mango")).toBe(false);
    expect(matchesSearch("bandeja paisa", "paisa bandeja")).toBe(true);
  });
  it("matches everything for a blank query", () => {
    expect(matchesSearch("anything", "   ")).toBe(true);
  });
});

describe("matchesSearch in the other language", () => {
  it("matches only from the start of a word", () => {
    expect(matchesSearch("pastel de maiz", "corn", "corn cake")).toBe(true);
    expect(matchesSearch("pastel de maiz", "cak", "corn cake")).toBe(true);
    expect(matchesSearch("pastel de maiz", "ake", "corn cake")).toBe(false);
    expect(matchesSearch("carne asada", "tea", "grilled steak")).toBe(false);
  });
  it("keeps substring matching in the page language", () => {
    expect(matchesSearch("champinones", "ham", "mushrooms")).toBe(true);
    expect(matchesSearch("grilled steak", "tea", "carne")).toBe(true);
  });
  it("lets each word match in either language", () => {
    expect(matchesSearch("corn cake with cheese", "arepa cheese", "arepa con queso")).toBe(true);
    expect(matchesSearch("corn cake with cheese", "arepa carne", "arepa con queso")).toBe(false);
  });
  it("is unchanged without the other text", () => {
    expect(matchesSearch("corn cake", "arepa")).toBe(false);
  });
});

describe("menu search counts", () => {
  const available = menuItems.filter((i) => i.available !== false);
  const hits = (locale: Locale, q: string) => {
    const other = locale === "es" ? "en" : "es";
    return available.filter((i) => matchesSearch(searchText(i, locale), q, searchText(i, other)));
  };
  it.each([
    ["en", "arepa", 8],
    ["en", "pollo", 5],
    ["en", "camaron", 5],
    ["es", "chicken", 14],
    ["es", "shrimp", 5],
    ["es", "tea", 1],
  ] as const)("%s: %s finds %i dishes", (locale, q, n) => {
    expect(available).toHaveLength(139);
    expect(hits(locale, q).map((i) => i.id)).toHaveLength(n);
  });
  it("finds only the tea itself for tea on the Spanish page, not the steaks", () => {
    expect(hits("es", "tea").map((i) => i.id)).toEqual(["te"]);
  });
  it("ignores accents and case in both languages", () => {
    expect(hits("en", "CAMARÓN")).toEqual(hits("en", "camaron"));
    expect(hits("es", "Chícken")).toEqual(hits("es", "chicken"));
  });
  it("finds a mixed-language query", () => {
    expect(hits("en", "arepa cheese").length).toBeGreaterThan(0);
  });
});

describe("isTrackableSearchTerm", () => {
  it("accepts dish searches", () => {
    expect(isTrackableSearchTerm("bandeja")).toBe(true);
    expect(isTrackableSearchTerm("jugo de mora")).toBe(true);
    expect(isTrackableSearchTerm("combo 2")).toBe(true);
  });
  it("rejects emails and phone numbers", () => {
    expect(isTrackableSearchTerm("a@b.co")).toBe(false);
    expect(isTrackableSearchTerm("7186723456")).toBe(false);
    expect(isTrackableSearchTerm("718 672 3456")).toBe(false);
    expect(isTrackableSearchTerm("12345")).toBe(false);
  });
});
