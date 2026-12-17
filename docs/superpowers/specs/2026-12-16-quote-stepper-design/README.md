# Quote stepper on dishes already in the quote (2026-12-16)

## Why

The owner (via the developer) wants visitors to see at a glance which dishes they already added to the quote list,
without opening the cart. Today every "Agregar" button looks the same whatever the list holds.

## Goals

- A dish that is in the quote shows a filled green stepper `[ − 2 + ]` in place of its "Agregar" button, everywhere
  the button appears: menu photo cards and rows, home Favorites cards, the dish dialog.
- The number is that dish's total across all its lines (sizes/flavors summed).
- It stays in sync with the cart: changes from the quote panel, another tab, or a later visit show at once.

## Non-goals

- No change to the quote panel, prices, totals, the catering page or the add picker.
- No new GA4 event (removals are not tracked).
- Without JS nothing changes (no button, as today).

## Approaches (look chosen by the developer on a phone mockup, 2026-12-16)

- A. Button turns filled "✓ Agregado · 2", tap adds another.
- **B. Stepper `[ − 2 + ]` (picked).**
- C. "✓ En la lista · 2", tap opens the cart.

## Design

1. **States.** Qty 0: the current "Agregar" button. Qty ≥ 1: the stepper, filled green-900 with cream text, same
   width as the button so nothing shifts. Back to "Agregar" at 0.
2. **"+"** behaves exactly like "Agregar" today: adds one at once, or opens the size/flavor picker for the 6 items
   with options (jugos naturales, mazamorra, margarita, mojito, chuleta, lomo).
3. **"−" rule (approved).** If the dish has one line in the quote, it lowers that line by one (removing it at 0). If
   it has two or more lines (different size/flavor), it opens the quote panel so the visitor picks which to lower;
   nothing is removed by surprise.
4. **Accessibility.** "+"/"−" reuse the panel's labels ("Uno más de {name}" / "Uno menos de {name}"); the stepper is a
   group named "{name}: {count} en tu cotización". Removals are announced ("Quitado: {name}") in the same polite
   region as adds. When a control swaps (button ↔ stepper) the focus moves to its counterpart ("+" after the first
   add, "Agregar" after the last removal), including when the picker closes.
5. **Rendering.** Menu and home controls stay server-rendered with no per-dish hydration: the existing page-level
   `QuoteAddHost` syncs them from the cart store and handles clicks by delegation. The dish dialog (already a client
   component) renders its control from the store itself.

## Left to the builder

Exact markup and attribute names, as long as the plan's interfaces hold.
