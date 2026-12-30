// Menu-free class strings shared by AddToQuoteButton (server) and DishDialog's QuoteControl (client).
// The stepper has no border (its white ring takes no space) so its height equals the "Agregar" button's (44px): swapping them shifts nothing.

export const quoteFocusClass =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid";

export const quoteAddClass = `inline-flex min-h-11 w-[8.25rem] items-center justify-center gap-1 rounded-control border-2 border-green-900 bg-white px-3 text-sm font-bold text-green-900 transition-colors hover:bg-green-900 hover:text-cream-50 ${quoteFocusClass} focus-visible:outline-green-900`;

export const quoteStepperClass =
  "inline-flex min-h-11 w-[8.25rem] items-center justify-between rounded-control bg-green-900 text-sm font-bold text-cream-50 ring-2 ring-white";

export const quoteStepButtonClass = `inline-flex min-h-11 min-w-11 items-center justify-center rounded-control focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid focus-visible:outline-cream-50`;
