import type { CSSProperties } from "react";
import { AddToQuoteButton, type AddLabels } from "@/components/quote/AddToQuoteButton";
import { Img } from "@/components/ui/Img";
import { formatPrice } from "@/lib/format";
import type { Locale, MenuItem, Photo } from "@/types/content";

/**
 * Home favorite as a house front: framed photo, name, short line, and a painted plinth with the price and the quote
 * control. `colors` are the house's paint and trim; `note` overrides the item's description.
 */
export function DishCard({ item, photo, locale, note, sizes, openLabel, addLabels, colors }: { item: MenuItem; photo: Photo; locale: Locale; note?: string; sizes: string; openLabel: string; addLabels: AddLabels; colors: { main: string; trim: string } }) {
  const line = note ?? item.description?.[locale];
  return (
    <article
      data-focus-box
      style={{ "--c": colors.main, "--t": colors.trim } as CSSProperties}
      className="group relative flex h-full flex-col border-x border-sand-100 bg-white px-3 xl:px-4"
    >
      <div className="mt-5 aspect-square overflow-hidden border-[9px] border-(--c) outline-3 outline-(--t) outline-solid">
        <Img photo={photo} locale={locale} sizes={sizes} className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105" />
      </div>
      {/* The ring is white inside green, so it reads on the white wall and on the painted plinth. */}
      <h3 className="mt-4 text-[1.25rem] leading-tight text-(--c)">
        <a href={photo.src} data-dish={item.id} data-focus-ring aria-label={openLabel.replace("{name}", item.name[locale])} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:shadow-[inset_0_0_0_3px_var(--color-green-900)] focus-visible:after:outline-[3px] focus-visible:after:-outline-offset-6 focus-visible:after:outline-white focus-visible:after:outline-solid">
          {item.name[locale]}
        </a>
      </h3>
      {line && <p className="mt-2 text-[0.95rem] leading-normal">{line}</p>}
      <div className="-mx-3 mt-auto pt-4 xl:-mx-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-[9px] border-(--t) bg-(--c) px-3 py-4 text-white xl:px-4">
          {item.price !== undefined && <span className="font-display text-2xl font-extrabold">{formatPrice(item.price)}</span>}
          {/* The control's own ring is green: on the plinth it takes the cream one. */}
          <div className="relative z-10 ml-auto [&_button:focus-visible]:outline-cream-50">
            <AddToQuoteButton item={item} name={item.name[locale]} location="home" labels={addLabels} />
          </div>
        </div>
      </div>
    </article>
  );
}
