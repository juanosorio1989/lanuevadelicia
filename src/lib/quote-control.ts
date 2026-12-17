// Menu-free helper shared by QuoteAddHost and QuotePanelHost (both load on pages without the menu data).

/**
 * The visible counterpart of a quote-control button that the cart sync hid ("Agregar" <-> the stepper's "+" or "-").
 * Returns the element itself when it is still shown or is not part of a `[data-quote-control]`.
 */
export function liveTarget(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const control = el.closest<HTMLElement>("[data-quote-control]");
  if (!control) return el;
  if (!el.hidden && !el.closest("[hidden]")) return el;
  const stepper = control.querySelector<HTMLElement>("[data-quote-stepper]");
  if (stepper && !stepper.hidden) return stepper.querySelector<HTMLElement>("button[data-quote-add]");
  return control.querySelector<HTMLElement>("button[data-quote-add]:not([data-quote-stepper] *)");
}
