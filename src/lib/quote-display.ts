// Server-side only: turns a menu item into plain strings for the client add-to-quote host (the client never imports
// the menu). Variant/flavor keys are the Spanish labels, as stored in quote lines.
import type { Locale, MenuItem } from "@/types/content";
import { formatCents, itemChoices } from "./quote";

export type AddableItem = {
  id: string;
  name: string;
  variants: { key?: string; label?: string; price: string }[];
  flavors: { key: string; label: string }[];
};

export function toAddable(item: MenuItem, locale: Locale): AddableItem {
  const { variants, flavors } = itemChoices(item);
  return {
    id: item.id,
    name: item.name[locale],
    variants: variants.map((v) => ({
      ...(v.key !== undefined && { key: v.key }),
      ...(v.label && { label: v.label[locale] }),
      price: formatCents(v.cents),
    })),
    flavors: flavors.map((f) => ({ key: f.key, label: f.label[locale] })),
  };
}

/** An item can go in the quote only when it has at least one price and is not marked `quote: false`. */
export function isAddable(item: MenuItem): boolean {
  return item.quote !== false && itemChoices(item).variants.length > 0;
}
