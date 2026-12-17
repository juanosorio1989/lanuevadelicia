import { Minus, Plus } from "lucide-react";
import { isAddable } from "@/lib/quote-display";
import type { MenuItem } from "@/types/content";

/** `increase` and `decrease` are templates with {name} ("Uno más de {name}"), passed raw. */
export type AddLabels = { add: string; addAria: string; increase: string; decrease: string };

/**
 * Server component. A `[data-quote-control]` wrapper holds the "Agregar" button and a stepper (minus, count, plus);
 * QuoteAddHost shows one or the other from the cart. "Agregar" is rendered `invisible` (not `hidden`): the space is
 * reserved so revealing it after hydration does not shift the layout (CLS); the host removes the class once hydrated,
 * so there is no dead button without JS. The stepper is `hidden` on the server, so without JS only the (invisible)
 * button's space shows. Both are `w-[8.25rem]` so swapping them never shifts the layout.
 * Renders nothing for an item without a price.
 */
export function AddToQuoteButton({
  item,
  name,
  location,
  labels,
  className = "",
}: {
  item: MenuItem;
  name: string;
  location: "menu" | "home";
  labels: AddLabels;
  className?: string;
}) {
  if (!isAddable(item)) return null;
  const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid";
  return (
    <span data-quote-control={item.id} className={`inline-flex ${className}`.trim()}>
      <button
        type="button"
        data-quote-add={item.id}
        data-quote-location={location}
        aria-label={labels.addAria.replace("{name}", name)}
        className={`invisible inline-flex min-h-11 w-[8.25rem] items-center justify-center gap-1 rounded-full border-2 border-green-900 px-3 text-sm font-bold text-green-900 transition-colors hover:bg-green-900 hover:text-cream-50 ${focus} focus-visible:outline-green-900`}
      >
        <Plus aria-hidden="true" size={16} />
        {labels.add}
      </button>
      <span
        data-quote-stepper=""
        role="group"
        hidden
        className="inline-flex min-h-11 w-[8.25rem] items-center justify-between rounded-full border-2 border-green-900 bg-green-900 text-sm font-bold text-cream-50"
      >
        <button
          type="button"
          data-quote-minus={item.id}
          aria-label={labels.decrease.replace("{name}", name)}
          className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full ${focus} focus-visible:outline-cream-50`}
        >
          <Minus aria-hidden="true" size={16} />
        </button>
        <span data-quote-count="" aria-hidden="true">
          1
        </span>
        <button
          type="button"
          data-quote-add={item.id}
          data-quote-location={location}
          aria-label={labels.increase.replace("{name}", name)}
          className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full ${focus} focus-visible:outline-cream-50`}
        >
          <Plus aria-hidden="true" size={16} />
        </button>
      </span>
    </span>
  );
}
