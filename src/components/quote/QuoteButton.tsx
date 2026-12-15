"use client";

import { ShoppingBag } from "lucide-react";
import { openQuotePanel } from "@/lib/quote-ui";
import { useQuoteCount } from "@/lib/quote-store";

type Props = { label: string; /** Templates with {count}. */ countOne: string; countOther: string; variant: "header" | "bar"; className?: string };

/** Opens the quote panel. Renders before hydration (count hidden at 0); a click before hydration does nothing. */
export function QuoteButton({ label, countOne, countOther, variant, className = "" }: Props) {
  const count = useQuoteCount();
  const aria = count > 0 ? `${label}, ${(count === 1 ? countOne : countOther).replace("{count}", String(count))}` : label;
  const badge =
    count > 0 ? (
      <span
        aria-hidden="true"
        className="absolute -top-1.5 -right-2.5 inline-flex min-w-5 items-center justify-center rounded-full bg-terra-700 px-1 text-xs leading-5 font-bold text-white"
      >
        {count}
      </span>
    ) : null;
  if (variant === "header") {
    return (
      <button
        type="button"
        data-quote-button=""
        aria-label={aria}
        onClick={openQuotePanel}
        className={`hidden min-h-11 items-center gap-2 text-sm font-bold whitespace-nowrap hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-cream-50 lg:inline-flex lg:min-w-11 lg:justify-center ${className}`}
      >
        <span className="relative inline-flex">
          <ShoppingBag aria-hidden="true" size={18} />
          {badge}
        </span>
        <span aria-hidden="true" className="hidden xl:inline">
          {label}
        </span>
      </button>
    );
  }
  return (
    <button
      type="button"
      data-quote-button=""
      data-testid="bottom-bar-quote"
      aria-label={aria}
      onClick={openQuotePanel}
      className={className}
    >
      <span className="relative inline-flex">
        <ShoppingBag aria-hidden="true" size={20} />
        {badge}
      </span>
      <span aria-hidden="true" className="max-w-full truncate">
        {label}
      </span>
    </button>
  );
}
