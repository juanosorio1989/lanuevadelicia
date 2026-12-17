// Tiny menu-free helper: any client island opens the quote panel through a window event.
export const QUOTE_OPEN_EVENT = "lnd:quote-open";

export function openQuotePanel(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(QUOTE_OPEN_EVENT));
}
