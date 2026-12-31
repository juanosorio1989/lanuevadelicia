import { AddToQuoteButton, type AddLabels } from "@/components/quote/AddToQuoteButton";
import { formatPrice } from "@/lib/format";
import { searchText } from "@/lib/search";
import type { Locale, MenuItem } from "@/types/content";

/** `open` is a template with a {name} placeholder ("Ver {name}"). */
export type MenuLabels = { favorite: string; open: string } & AddLabels;
export type ItemHeading = "h3" | "h4";

/** Priced options as lines ("En leche $7"), unpriced options as one neutral list (flavors, grill/breaded...). */
export function ItemOptions({ item, locale }: { item: MenuItem; locale: Locale }) {
  const priced = item.options?.filter((o) => o.price !== undefined) ?? [];
  const plain = item.options?.filter((o) => o.price === undefined) ?? [];
  if (priced.length === 0 && plain.length === 0) return null;
  return (
    <div className="mt-1 text-muted-600">
      {plain.length > 0 && <p>{plain.map((o) => o.label[locale]).join(" · ")}</p>}
      {priced.length > 0 && (
        <ul>
          {priced.map((o) => (
            <li key={o.label.es} className="flex justify-between gap-3">
              <span>{o.label[locale]}</span>
              <span className="font-bold text-terra-700">{formatPrice(o.price!)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function FavoriteTag({ label }: { label: string }) {
  return <span className="ml-1.5 inline-block rounded-md bg-sand-100 px-1.5 text-[0.6875rem] font-bold text-green-900">{label}</span>;
}

/** Text-list row: name, short description, price on the right, dotted separator. */
export function MenuItemRow({ item, locale, labels, heading: H = "h3" }: { item: MenuItem; locale: Locale; labels: MenuLabels; heading?: ItemHeading }) {
  return (
    <li
      data-item="row"
      data-search={searchText(item, locale)}
      data-search-other={searchText(item, locale === "es" ? "en" : "es")}
      data-featured={item.featured ? "" : undefined}
      className="flex justify-between gap-3 border-b border-dotted border-muted-600/40 py-2.5 text-sm"
    >
      <div className="min-w-0">
        <H className="font-sans tracking-normal text-wrap text-sm font-bold">
          {item.name[locale]}
          {item.featured && <FavoriteTag label={labels.favorite} />}
        </H>
        {item.description && <p className="text-muted-600">{item.description[locale]}</p>}
        <ItemOptions item={item} locale={locale} />
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {item.price !== undefined && <span className="font-bold text-terra-700">{formatPrice(item.price)}</span>}
        <AddToQuoteButton item={item} name={item.name[locale]} location="menu" labels={labels} />
      </div>
    </li>
  );
}
