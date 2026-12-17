// Quote pricing (spec 2026-12-15-quote-cart-design/cart.md). Pure module: no React, DOM or Next imports, because the
// catering Pages Function reuses it to recompute the quote it emails. All money is integer cents; each rounding step
// rounds up to the cent. The to-go fee is never added here (owner, 2026-12-15); the UI shows it as a note only.
import { menuItems } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import type { L10n, MenuItem } from "@/types/content";
import { lineKey, type QuoteLine } from "./quote-line";

export type { QuoteLine };
export { lineKey };
/** A price choice. The item's own price has no key and no label. */
export type Variant = { key?: string; label?: L10n; cents: number };
export type ItemChoices = { variants: Variant[]; flavors: { key: string; label: L10n }[] };
export type PricedLine = QuoteLine & {
  key: string;
  item: MenuItem;
  variantLabel?: L10n;
  flavorLabel?: L10n;
  unitCents: number;
  totalCents: number;
};
export type Quote = {
  lines: PricedLine[];
  units: number;
  subtotalCents: number;
  taxCents: number;
  cashTotalCents: number;
  cardSurchargeCents: number;
  cardTotalCents: number;
};

const MAX_QTY = 99;

/** Integer division rounded up (non-negative operands). */
const ceilDiv = (a: number, b: number) => Math.floor((a + b - 1) / b);

export function toCents(price: number): number {
  return Math.round(price * 100);
}

/** Price variants (own price first, then priced options in menu order) and flavors (unpriced options). */
export function itemChoices(item: MenuItem): ItemChoices {
  const variants: Variant[] = item.price === undefined ? [] : [{ cents: toCents(item.price) }];
  const flavors: ItemChoices["flavors"] = [];
  for (const o of item.options ?? []) {
    if (o.price === undefined) flavors.push({ key: o.label.es, label: o.label });
    else variants.push({ key: o.label.es, label: o.label, cents: toCents(o.price) });
  }
  return { variants, flavors };
}

/** Prices one line, or returns null when the item, its choices or the quantity are not valid. */
export function resolveLine(l: QuoteLine, items: MenuItem[] = menuItems): PricedLine | null {
  if (!Number.isInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY) return null;
  const item = items.find((i) => i.id === l.itemId);
  if (!item || item.quote === false) return null;
  const { variants, flavors } = itemChoices(item);

  // Absent variant means the item's own price, the only variant without a key.
  const variant = variants.find((v) => v.key === l.variant);
  if (!variant) return null;

  let flavorLabel: L10n | undefined;
  if (flavors.length > 0) {
    const flavor = flavors.find((f) => f.key === l.flavor);
    if (!flavor) return null;
    flavorLabel = flavor.label;
  } else if (l.flavor !== undefined) return null;

  // Built field by field so unknown properties from request JSON never flow through.
  const { itemId, variant: variantKey, flavor, qty } = l;
  return {
    itemId,
    ...(variantKey !== undefined && { variant: variantKey }),
    ...(flavor !== undefined && { flavor }),
    qty,
    key: lineKey(l),
    item,
    variantLabel: variant.label,
    flavorLabel,
    unitCents: variant.cents,
    totalCents: variant.cents * l.qty,
  };
}

/** Prices every valid line (bad lines are dropped, nothing is merged) and computes the totals. */
export function computeQuote(lines: QuoteLine[], items: MenuItem[] = menuItems): Quote {
  const priced = lines.map((l) => resolveLine(l, items)).filter((l): l is PricedLine => l !== null);
  const { salesTaxPer100k, cardSurchargePer100k } = restaurant.pricing;
  const subtotalCents = priced.reduce((sum, l) => sum + l.totalCents, 0);
  const taxCents = ceilDiv(subtotalCents * salesTaxPer100k, 100000);
  const cashTotalCents = subtotalCents + taxCents;
  const cardSurchargeCents = ceilDiv(cashTotalCents * cardSurchargePer100k, 100000);
  return {
    lines: priced,
    units: priced.reduce((sum, l) => sum + l.qty, 0),
    subtotalCents,
    taxCents,
    cashTotalCents,
    cardSurchargeCents,
    cardTotalCents: cashTotalCents + cardSurchargeCents,
  };
}

/** Resolves every line, merges lines that share a key (summed, clamped to 99) and drops invalid ones. */
export function normalizeLines(lines: QuoteLine[], items: MenuItem[] = menuItems): QuoteLine[] {
  const map = new Map<string, QuoteLine>();
  for (const l of lines) {
    const r = resolveLine(l, items);
    if (!r) continue;
    const prev = map.get(r.key);
    if (prev) prev.qty = Math.min(MAX_QTY, prev.qty + r.qty);
    else
      map.set(r.key, {
        itemId: r.itemId,
        ...(r.variant !== undefined && { variant: r.variant }),
        ...(r.flavor !== undefined && { flavor: r.flavor }),
        qty: r.qty,
      });
  }
  return [...map.values()];
}

/** 1750 -> "$17.50", 123456 -> "$1,234.56". Input must be non-negative integer cents. */
export function formatCents(c: number): string {
  const dollars = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `$${dollars}.${String(c % 100).padStart(2, "0")}`;
}

/** A rate in thousandths of a percent: 8875 -> "8.875%", 4000 -> "4%". */
export function formatPercent(per100k: number): string {
  const whole = Math.floor(per100k / 1000);
  const frac = String(per100k % 1000).padStart(3, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}%` : `${whole}%`;
}
