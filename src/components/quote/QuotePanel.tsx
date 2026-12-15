"use client";

import { useEffect, useMemo, useRef } from "react";
import { Minus, Plus, X } from "lucide-react";
import { TrackedLink } from "@/components/layout/TrackedLink";
import { restaurant } from "@/data/restaurant";
import type { Locale } from "@/i18n/routing";
import { telHref } from "@/lib/links";
import { computeQuote, formatCents, formatPercent, type PricedLine } from "@/lib/quote";
import { replaceLines, setQty, useQuoteLines } from "@/lib/quote-store";
import type { QuoteLine } from "@/lib/quote-line";

export type QuotePanelStrings = {
  title: string;
  /** Templates with {count}. */
  countOne: string;
  countOther: string;
  close: string;
  /** Templates with {name}. */
  increase: string;
  decrease: string;
  removeAll: string;
  toGo: string;
  subtotal: string;
  tax: string;
  cash: string;
  card: string;
  cocktails: string;
  notOrder: string;
  appPrices: string;
  call: string;
  catering: string;
  empty: string;
  seeMenu: string;
};
export type QuotePanelProps = { open: boolean; strings: QuotePanelStrings; locale: Locale; onClosed: () => void };

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-green-900";
const stepBtn = `inline-flex size-11 items-center justify-center rounded-full border-2 border-green-900 text-green-900 hover:bg-green-900 hover:text-cream-50 ${focusRing}`;

/** Drops the priced fields and merges lines that share a key (older saved carts could hold duplicates). */
function normalize(priced: PricedLine[]): QuoteLine[] {
  const map = new Map<string, QuoteLine>();
  for (const l of priced) {
    const prev = map.get(l.key);
    if (prev) prev.qty = Math.min(99, prev.qty + l.qty);
    else
      map.set(l.key, {
        itemId: l.itemId,
        ...(l.variant !== undefined && { variant: l.variant }),
        ...(l.flavor !== undefined && { flavor: l.flavor }),
        qty: l.qty,
      });
  }
  return [...map.values()];
}

export function QuotePanel({ open, strings: t, locale, onClosed }: QuotePanelProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const lines = useQuoteLines();
  const quote = useMemo(() => computeQuote(lines), [lines]);
  const pricing = restaurant.pricing;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      closeBtn.current?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  // Prune lines the menu no longer knows (and merge duplicates) once the panel is open.
  useEffect(() => {
    if (!open) return;
    const clean = normalize(quote.lines);
    if (clean.length !== lines.length) replaceLines(clean);
  }, [open, quote, lines.length]);

  const name = (l: PricedLine) => l.item.name[locale];
  const detail = (l: PricedLine) => [l.variantLabel?.[locale], l.flavorLabel?.[locale]].filter(Boolean).join(" · ");
  const hasCocktail = quote.lines.some((l) => l.item.category === "cocteles");
  const row = "flex items-baseline justify-between gap-3";

  return (
    <dialog
      ref={ref}
      data-quote-panel=""
      aria-labelledby="quote-panel-title"
      onClose={onClosed}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      className="m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-cream-50 p-0 backdrop:bg-black/70 lg:ml-auto lg:w-[28rem]"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-sand-100 p-4">
          <h2 id="quote-panel-title" className="font-display text-xl font-bold">
            {t.title}
            {quote.units > 0 && <span className="ml-2 text-sm font-normal text-muted-600">{(quote.units === 1 ? t.countOne : t.countOther).replace("{count}", String(quote.units))}</span>}
          </h2>
          <button
            ref={closeBtn}
            type="button"
            onClick={() => ref.current?.close()}
            aria-label={t.close}
            className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-green-900 text-cream-50 ${focusRing}`}
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 text-sm">
          {quote.lines.length === 0 ? (
            <div>
              <p>{t.empty}</p>
              <a href={`/${locale}/menu/`} onClick={() => ref.current?.close()} className={`mt-3 inline-flex min-h-11 items-center font-bold text-terra-700 underline ${focusRing}`}>
                {t.seeMenu}
              </a>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-sand-100">
                {quote.lines.map((l, i) => (
                  <li key={`${l.key}#${i}`} data-quote-line="" className="py-3">
                    <div className={row}>
                      <span className="font-bold">{name(l)}</span>
                      <span className="shrink-0 font-bold">{formatCents(l.totalCents)}</span>
                    </div>
                    {detail(l) && <p className="text-muted-600">{detail(l)}</p>}
                    <p className="text-muted-600">
                      {l.qty} × {formatCents(l.unitCents)}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <button type="button" aria-label={t.decrease.replace("{name}", name(l))} onClick={() => setQty(l.key, l.qty - 1)} className={stepBtn}>
                        <Minus aria-hidden="true" size={16} />
                      </button>
                      <button type="button" aria-label={t.increase.replace("{name}", name(l))} onClick={() => setQty(l.key, l.qty + 1)} className={stepBtn}>
                        <Plus aria-hidden="true" size={16} />
                      </button>
                      <button type="button" onClick={() => setQty(l.key, 0)} className={`ml-auto min-h-11 px-2 font-bold text-terra-700 underline ${focusRing}`}>
                        {t.removeAll}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1 border-t border-sand-100 pt-3">
                <div className={row}>
                  <dt>{t.subtotal}</dt>
                  <dd>{formatCents(quote.subtotalCents)}</dd>
                </div>
                <div className={row}>
                  <dt>{t.tax.replace("{rate}", formatPercent(pricing.salesTaxPer100k))}</dt>
                  <dd>{formatCents(quote.taxCents)}</dd>
                </div>
                <div className={`${row} font-bold`}>
                  <dt>{t.cash}</dt>
                  <dd>{formatCents(quote.cashTotalCents)}</dd>
                </div>
                <div className={`${row} font-bold`}>
                  <dt>{t.card.replace("{rate}", formatPercent(pricing.cardSurchargePer100k))}</dt>
                  <dd>{formatCents(quote.cardTotalCents)}</dd>
                </div>
              </dl>
              <div className="mt-3 space-y-1 text-muted-600">
                <p>{t.toGo.replace("{fee}", formatCents(pricing.toGoFeeCents))}</p>
                {hasCocktail && <p>{t.cocktails.replace("{price}", formatCents(restaurant.happyHourCocktailPrice * 100))}</p>}
                <p>{t.notOrder}</p>
                <p>{t.appPrices}</p>
              </div>
            </>
          )}
        </div>
        <div className="space-y-2 border-t border-sand-100 p-4 text-sm">
          <TrackedLink href={telHref()} event="click_call" params={{ location: "quote" }} variant="primary" className="w-full">
            {t.call}
          </TrackedLink>
          <a href={`/${locale}/catering/`} className={`flex min-h-11 items-center justify-center font-bold text-green-900 underline ${focusRing}`}>
            {t.catering}
          </a>
        </div>
      </div>
    </dialog>
  );
}
