# Focus not obscured by sticky bars (2026-12-16)

## Why

WCAG 2.2 2.4.11 Focus Not Obscured (Minimum). When someone moves through a page with the keyboard, the browser
scrolls the focused element into view, but it does not know about the sticky and fixed bars, so focus can land
under them:

- the sticky header on every page (shrinks from its full height to about 3rem past 80px of scroll), when tabbing
  backwards;
- on `/menu/`, the sticky toolbar (search, swipe hint, chips) under the header, which is much taller;
- below `lg` (1024px), the fixed bottom bar (Menu, Directions, Call, Quote), when tabbing forwards.

Logged as an open item in `docs/handoff.md` since 2026-11-17. The owner (developer) chose to fix it site-wide.

## Goals

- On every page, at 390px and at desktop width, a focused element is never fully or partly hidden behind the
  header, the menu toolbar or the bottom bar after the browser scrolls it into view.
- Focusing something inside a bar (header link, search box, chip) never moves the page.

## Non-goals

- Dialogs (mobile nav, dish dialog, quote panel and picker): they have their own scroll containers and cover the
  bars.
- No change to anchor jumps, the menu `scroll-margin` logic or the Specials "today" scroll.
- No change to the header, toolbar or bottom bar look or behavior.

## Approaches

- A. `scroll-padding` on the root scroller (first pick, dropped after a spike). Chromium honors it for focus, anchor
  jumps and `scrollIntoView`, but focusing anything inside a sticky bar then scrolls the page ~270-320px (the search
  box on `/menu/`, header links); a negative `scroll-margin` on the bars cancels it for links but not for the input.
- **B. A small global `focusin` script (picked by the developer, 2026-12-16).** After the browser's own focus scroll,
  if the focused element sits under a stuck top bar or behind the bottom bar, scroll the page by just the overlap.
  Elements inside the bars are ignored, so nothing jumps. Anchor jumps and the existing `scroll-margin` logic stay as
  they are. Without JS there is no correction (same as today).
- C. `scroll-margin` on every focusable element. Fragile (every new component must remember it) and cannot follow the
  header's changing height.

## Design

1. **Marking the bars.** Elements that cover content carry `data-obscures="top"` (header, `/menu/` toolbar) or
   `data-obscures="bottom"` (bottom bar below `lg`). No hard-coded heights: the script measures them when it runs.
2. **Top edge** = the largest `bottom` among visible `top` bars that are stuck (their `top` equals their computed CSS
   `top`; a toolbar still in the page flow does not count). **Bottom edge** = the smallest `top` among visible
   `bottom` bars, else the viewport height.
3. **When.** On `focusin`, only if the target matches `:focus-visible` (keyboard; mouse and touch never scroll), is
   not inside a `data-obscures` bar, and is not inside a `<dialog>`. It waits one animation frame so the browser's own
   scroll has happened, then measures. Text fields (input/textarea) match `:focus-visible` on tap or click in Chromium
   and Safari, so tapping a field partly behind a bar scrolls it clear; accepted. When the target matches
   `data-focus-ring` (the link that draws the ring of a `data-focus-box` card), the card box is measured instead of the
   target, unless the box is taller than the gap between the bars; any other target measures itself.
4. **How much.** Keep 0.25rem of air. If the target's top is above the top edge, scroll up by the difference; else if
   its bottom is below the bottom edge, scroll down by the difference, but never so far that its top goes above the
   top edge (tall targets align to the top). Instant scroll.
5. **Where.** A pure function computes the delta (unit-tested); a client component mounted once in the locale layout
   wires the listener.

## Tests

- Unit: the delta function (above, below, inside, tall target, no bars).
- e2e, 390px and 1280px: on `/es/menu/` scrolled deep, Shift+Tab back through menu items; each focused element's top
  is at or below the sticky stack's bottom. At 390px, Tab forward on the home page; each focused element's bottom is
  at or above the bottom bar's top. Focusing the search box and Tab into the chips mid-page does not move the page.
- Existing menu offset tests and the Specials tests stay green (they are untouched).

## Left to the builder

Component and file names inside the given folders; the exact way to read "stuck".
