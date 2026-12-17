// Tiny module shared by quote.ts (pricing) and quote-store.ts (cart store). It must not import the menu: the store
// loads on every page.

/** A stored cart line. `variant` = label.es of a priced option (absent = the item's own price);
 *  `flavor` = label.es of an unpriced option. */
export type QuoteLine = { itemId: string; variant?: string; flavor?: string; qty: number };

export function lineKey(l: Pick<QuoteLine, "itemId" | "variant" | "flavor">): string {
  return `${l.itemId}|${l.variant ?? ""}|${l.flavor ?? ""}`;
}

/** Total quantity of an item across all of its lines (variants and flavors included). */
export function itemQty(lines: QuoteLine[], itemId: string): number {
  return lines.reduce((sum, l) => (l.itemId === itemId ? sum + l.qty : sum), 0);
}

/** What a stepper's minus button does for an item. */
export type MinusAction =
  | { kind: "none" }
  | { kind: "set"; key: string; qty: number }
  | { kind: "panel" };

/** Minus on a stepper: nothing for an absent item; for exactly one line, set that line to qty - 1 (0 means remove);
 *  for two or more lines the choice is ambiguous, so open the panel. */
export function minusAction(lines: QuoteLine[], itemId: string): MinusAction {
  const own = lines.filter((l) => l.itemId === itemId);
  if (own.length === 0) return { kind: "none" };
  if (own.length === 1) return { kind: "set", key: lineKey(own[0]), qty: own[0].qty - 1 };
  return { kind: "panel" };
}
