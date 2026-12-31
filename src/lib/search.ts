import type { Locale, MenuItem } from "@/types/content";

/** Menu search helpers: accent- and case-insensitive, word-based matching. */

/** NFD, drop combining marks, lower-case; every run of non-letters/digits becomes one space; trimmed. */
export function normalizeSearch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * True when every word of the query matches, each in either way: anywhere in the page language's text, or from the
 * start of a word in the other language's (plain substrings there add noise: "tea" is inside "steak"). Both texts are
 * already normalized. A blank query matches.
 */
export function matchesSearch(normalizedText: string, query: string, otherText = ""): boolean {
  const q = normalizeSearch(query);
  if (q === "") return true;
  return q.split(" ").every((token) => normalizedText.includes(token) || ` ${otherText}`.includes(` ${token}`));
}

/** The normalized text of a menu item in one language (rendered as `data-search` and `data-search-other`). */
export function searchText(item: MenuItem, locale: Locale): string {
  return normalizeSearch(`${item.name[locale]} ${item.description?.[locale] ?? ""}`);
}

/** False for terms that look like an email or phone number: personal data must not reach GA4. */
export function isTrackableSearchTerm(term: string): boolean {
  if (term.includes("@")) return false;
  if (/\d{5,}/.test(term)) return false;
  return (term.match(/\d/g)?.length ?? 0) < 7;
}
