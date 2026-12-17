import { categories } from "@/data/menu";
import { formatPrice } from "@/lib/format";
import { isAddable } from "@/lib/quote-display";
import { getPhoto } from "@/lib/photo";
import type { Locale, MenuItem } from "@/types/content";

/** Plain strings for the client dish dialog. */
export type DishDisplay = {
  id: string;
  name: string;
  description?: string;
  note?: string;
  price?: string;
  /** True when the item has a price, so it can go in the quote. */
  addable: boolean;
  options: { label: string; price?: string }[];
  photo: { src: string; width: number; height: number; alt: string };
};

/** Server-side only (getPhoto pulls the manifest). Throws for an item without an image. */
export function toDishDisplay(item: MenuItem, locale: Locale): DishDisplay {
  if (!item.image) throw new Error(`Menu item ${item.id} has no image`);
  const photo = getPhoto(item.image);
  return {
    id: item.id,
    name: item.name[locale],
    description: item.description?.[locale],
    note: categories.find((c) => c.id === item.category)?.note?.[locale],
    price: item.price === undefined ? undefined : formatPrice(item.price),
    addable: isAddable(item),
    options: (item.options ?? []).map((o) => ({ label: o.label[locale], price: o.price === undefined ? undefined : formatPrice(o.price) })),
    photo: { src: photo.src, width: photo.width, height: photo.height, alt: photo.alt[locale] },
  };
}
