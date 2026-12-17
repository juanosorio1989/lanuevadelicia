import { Minus, Plus } from "lucide-react";
import { isAddable } from "@/lib/quote-display";
import type { MenuItem } from "@/types/content";
import {
  quoteAddClass,
  quoteStepButtonClass,
  quoteStepperClass,
} from "./quote-control-classes";

/** `increase` and `decrease` are templates with {name} ("Uno más de {name}"), passed raw. */
export type AddLabels = {
  add: string;
  addAria: string;
  increase: string;
  decrease: string;
};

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
  return (
    <span
      data-quote-control={item.id}
      className={`inline-flex ${className}`.trim()}
    >
      <button
        type="button"
        data-quote-add={item.id}
        data-quote-location={location}
        aria-label={labels.addAria.replace("{name}", name)}
        className={`invisible ${quoteAddClass}`}
      >
        <Plus aria-hidden="true" size={16} />
        {labels.add}
      </button>
      <span
        data-quote-stepper=""
        role="group"
        hidden
        className={quoteStepperClass}
      >
        <button
          type="button"
          data-quote-minus={item.id}
          aria-label={labels.decrease.replace("{name}", name)}
          className={quoteStepButtonClass}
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
          className={quoteStepButtonClass}
        >
          <Plus aria-hidden="true" size={16} />
        </button>
      </span>
    </span>
  );
}
