// Menu-free helper shared by QuoteAddHost and QuotePanelHost (both load on pages without the menu data).

/**
 * The visible counterpart of a quote-control button that the cart sync hid ("Agregar" <-> the stepper's "+" or "-").
 * Returns the element itself when it is still shown or is not part of a `[data-quote-control]`. A detached button
 * (the dish dialog re-renders its control from the cart) resolves to the open dish dialog's counterpart for the same
 * item id, or null when there is none.
 */
export function liveTarget(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  if (!el.isConnected) {
    // The dish dialog renders "Agregar" or the stepper from the cart, so its opener may have been unmounted: find the
    // control for the same dish in the dialog that is still open.
    const id = el.dataset.quoteMinus ?? el.dataset.quoteAdd;
    const dialog = document.querySelector<HTMLElement>("dialog[open]:not([data-quote-picker]):not([data-quote-panel])");
    const control = id ? dialog?.querySelector<HTMLElement>(`[data-quote-control="${CSS.escape(id)}"]`) : null;
    if (!control) return null;
    return control.querySelector<HTMLElement>("[data-quote-stepper] button[data-quote-add]") ?? control.querySelector<HTMLElement>("button[data-quote-add]");
  }
  const control = el.closest<HTMLElement>("[data-quote-control]");
  if (!control) return el;
  if (!el.hidden && !el.closest("[hidden]")) return el;
  const stepper = control.querySelector<HTMLElement>("[data-quote-stepper]");
  if (stepper && !stepper.hidden) return stepper.querySelector<HTMLElement>("button[data-quote-add]");
  return control.querySelector<HTMLElement>("button[data-quote-add]:not([data-quote-stepper] *)");
}
