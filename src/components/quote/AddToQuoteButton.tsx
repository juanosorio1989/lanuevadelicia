import { Plus } from "lucide-react";
import { isAddable } from "@/lib/quote-display";
import type { MenuItem } from "@/types/content";

export type AddLabels = { add: string; addAria: string };

/**
 * Server component. Rendered `invisible` (not `hidden`): the space is reserved so revealing the button after hydration
 * does not shift the layout (CLS); QuoteAddHost removes the class once hydrated, so there is no dead button without JS.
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
    <button
      type="button"
      data-quote-add={item.id}
      data-quote-location={location}
      aria-label={labels.addAria.replace("{name}", name)}
      className={`invisible inline-flex min-h-11 items-center gap-1 rounded-full border-2 border-green-900 px-3 text-sm font-bold text-green-900 transition-colors hover:bg-green-900 hover:text-cream-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-green-900 ${className}`.trim()}
    >
      <Plus aria-hidden="true" size={16} />
      {labels.add}
    </button>
  );
}
