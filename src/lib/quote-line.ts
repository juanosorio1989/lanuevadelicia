// Tiny module shared by quote.ts (pricing) and quote-store.ts (cart store). It must not import the menu: the store
// loads on every page.

/** A stored cart line. `variant` = label.es of a priced option (absent = the item's own price);
 *  `flavor` = label.es of an unpriced option. */
export type QuoteLine = { itemId: string; variant?: string; flavor?: string; qty: number };

export function lineKey(l: Pick<QuoteLine, "itemId" | "variant" | "flavor">): string {
  return `${l.itemId}|${l.variant ?? ""}|${l.flavor ?? ""}`;
}
