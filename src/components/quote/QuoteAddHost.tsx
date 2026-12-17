"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { itemQty, minusAction } from "@/lib/quote-line";
import { openQuotePanel } from "@/lib/quote-ui";
import { addLine, getLines, setQty, useQuoteLines } from "@/lib/quote-store";
import type { AddableItem } from "@/lib/quote-display";

export type QuoteAddStrings = {
  add: string;
  /** Template with {name}. */
  added: string;
  /** Template with {name}. */
  removed: string;
  /** Template with {name} and {count}: the stepper group's label. */
  inQuote: string;
  choose: string;
  size: string;
  flavor: string;
  cancel: string;
};

type Location = "menu" | "home" | "dish";

/**
 * The visible counterpart of a control button that the sync hid ("Agregar" <-> the stepper's "+"); the element itself
 * when it is still shown or not part of a control.
 */
function liveTarget(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const control = el.closest<HTMLElement>("[data-quote-control]");
  if (!control) return el;
  if (!el.hidden && !el.closest("[hidden]")) return el;
  const stepper = control.querySelector<HTMLElement>("[data-quote-stepper]");
  if (stepper && !stepper.hidden) return stepper.querySelector<HTMLElement>("button[data-quote-add]");
  return control.querySelector<HTMLElement>("button[data-quote-add]:not([data-quote-stepper] *)");
}

/**
 * One per page. Keeps every `[data-quote-control]` outside a dialog in step with the cart (stepper when the item is in
 * the quote, "Agregar" otherwise) and handles the stepper's minus. Reveals (drops the `invisible` class of) every `[data-quote-add]` button after hydration and handles clicks by delegation. An item with
 * one price and no flavors is added at once; otherwise a native <dialog> asks for the size and/or flavor. A polite
 * live region announces each add. Sets `data-ready` on its root once the listener is attached (e2e waits for it).
 */
export function QuoteAddHost({ items, strings }: { items: AddableItem[]; strings: QuoteAddStrings }) {
  const root = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [picking, setPicking] = useState<{ item: AddableItem; location: Location } | null>(null);
  const [variant, setVariant] = useState(0);
  const [flavor, setFlavor] = useState(0);
  const lines = useQuoteLines();
  // The control button that was clicked and may get hidden by the next sync: focus moves to its counterpart.
  const handoff = useRef<HTMLElement | null>(null);

  const announce = useCallback((text: string, from: HTMLElement | null) => {
    // The host root is inert while a modal dish dialog is open, so announce in the open dialog's own region.
    const region = (from?.closest("dialog[open]") ?? root.current)?.querySelector<HTMLElement>("[data-quote-status]");
    if (!region) return;
    region.textContent = ""; // cleared first so the same message is announced again
    requestAnimationFrame(() => {
      region.textContent = text;
    });
  }, []);

  const commit = useCallback(
    (item: AddableItem, location: Location, from: HTMLElement | null, v?: string, f?: string) => {
      handoff.current = from;
      addLine({ itemId: item.id, ...(v !== undefined && { variant: v }), ...(f !== undefined && { flavor: f }) });
      track("add_to_quote", { item_id: item.id, location });
      announce(strings.added.replace("{name}", item.name), from);
    },
    [strings.added, announce],
  );

  useEffect(() => {
    const el = root.current;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      const minus = (e.target as Element | null)?.closest<HTMLElement>("[data-quote-minus]");
      if (minus) {
        e.preventDefault();
        const id = minus.dataset.quoteMinus ?? "";
        const action = minusAction(getLines(), id);
        if (action.kind === "panel") openQuotePanel();
        else if (action.kind === "set") {
          handoff.current = minus;
          setQty(action.key, action.qty);
          const name = items.find((i) => i.id === id)?.name ?? "";
          announce(strings.removed.replace("{name}", name), minus);
        }
        return;
      }
      const btn = (e.target as Element | null)?.closest<HTMLElement>("[data-quote-add]");
      if (!btn) return;
      const item = items.find((i) => i.id === btn.dataset.quoteAdd);
      if (!item) return;
      const location = (btn.dataset.quoteLocation ?? "menu") as Location;
      e.preventDefault();
      if (item.variants.length === 1 && item.flavors.length === 0) {
        commit(item, location, btn, item.variants[0].key);
        return;
      }
      opener.current = btn;
      setVariant(0);
      setFlavor(0);
      setPicking({ item, location });
    };
    document.querySelectorAll<HTMLElement>("[data-quote-add]").forEach((b) => b.classList.remove("invisible"));
    document.addEventListener("click", onClick);
    el?.setAttribute("data-ready", "");
    return () => {
      document.removeEventListener("click", onClick);
      el?.removeAttribute("data-ready");
    };
  }, [items, commit, announce, strings.removed]);

  // Sync every control outside a dialog (the dish dialog renders its own) with the cart.
  useEffect(() => {
    const from = handoff.current;
    handoff.current = null;
    document.querySelectorAll<HTMLElement>("[data-quote-control]").forEach((ctrl) => {
      if (ctrl.closest("dialog")) return;
      const id = ctrl.dataset.quoteControl ?? "";
      const qty = itemQty(lines, id);
      const add = ctrl.querySelector<HTMLElement>(":scope > button[data-quote-add]");
      const stepper = ctrl.querySelector<HTMLElement>("[data-quote-stepper]");
      if (!add || !stepper) return;
      add.hidden = qty > 0;
      stepper.hidden = qty === 0;
      if (qty === 0) return;
      const count = stepper.querySelector("[data-quote-count]");
      if (count) count.textContent = String(qty);
      const name = items.find((i) => i.id === id)?.name ?? "";
      stepper.setAttribute("aria-label", strings.inQuote.replace("{name}", name).replace("{count}", String(qty)));
    });
    if (from && from.closest("[data-quote-control]") && !from.closest("dialog")) liveTarget(from)?.focus();
  }, [lines, items, strings.inQuote]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (picking && !d.open) d.showModal();
    if (!picking && d.open) d.close();
  }, [picking]);

  const confirm = () => {
    if (!picking) return;
    const { item, location } = picking;
    commit(item, location, opener.current, item.variants[variant]?.key, item.flavors[flavor]?.key);
    setPicking(null);
  };

  const item = picking?.item;
  return (
    <div ref={root} data-quote-host="">
      <div role="status" data-quote-status="" className="sr-only" />
      <dialog
        ref={dialogRef}
        data-quote-picker=""
        aria-labelledby="quote-picker-title"
        onClose={() => {
          setPicking(null);
          liveTarget(opener.current)?.focus();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
        className="m-auto w-[min(92vw,26rem)] rounded-card bg-cream-50 p-0 backdrop:bg-black/70"
      >
        {item && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              confirm();
            }}
            className="p-5 text-sm"
          >
            <h2 id="quote-picker-title" className="font-display text-lg font-bold">
              {item.name}
            </h2>
            <p className="mt-0.5 text-muted-600">{strings.choose}</p>
            {item.variants.length >= 2 && (
              <fieldset className="mt-3">
                <legend className="font-bold">{strings.size}</legend>
                {item.variants.map((v, i) => (
                  <label key={v.key ?? "base"} className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input type="radio" name="quote-variant" checked={variant === i} onChange={() => setVariant(i)} className="size-4 accent-green-900" />
                    <span className="flex-1">{v.label ?? item.name}</span>
                    <span className="font-bold text-terra-700">{v.price}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {item.flavors.length > 0 && (
              <fieldset className="mt-3">
                <legend className="font-bold">{strings.flavor}</legend>
                {item.flavors.map((f, i) => (
                  <label key={f.key} className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input type="radio" name="quote-flavor" checked={flavor === i} onChange={() => setFlavor(i)} className="size-4 accent-green-900" />
                    <span>{f.label}</span>
                  </label>
                ))}
              </fieldset>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="min-h-11 rounded-full border-2 border-green-900 px-5 font-bold text-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-green-900"
              >
                {strings.cancel}
              </button>
              <button
                type="submit"
                className="min-h-11 rounded-full bg-terra-700 px-5 font-bold text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-green-900"
              >
                {strings.add}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
