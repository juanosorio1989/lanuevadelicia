# Quote stepper Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A dish already in the quote shows a filled `[ − n + ]` stepper instead of "Agregar" (menu cards and rows,
home Favorites, dish dialog), kept in sync with the cart.

**Architecture:** Two pure helpers (`itemQty`, `minusAction`) in the menu-free `quote-line.ts`. Menu/home controls stay
server-rendered: `AddToQuoteButton` renders the button plus a hidden stepper; the page's `QuoteAddHost` subscribes to
the store, toggles them and handles "−" by delegation ("+" keeps `data-quote-add`, so adding is unchanged). The dish
dialog renders its control from the store with React; the host skips anything inside a `dialog` when syncing.

**Tech Stack:** Next.js 16 static export, React 19, next-intl, Tailwind 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-16-quote-stepper-design/README.md`

**Branch:** `quote-stepper`.

## Routing

| Task | What | Implementer | Reviewer | Why |
|------|------|-------------|----------|-----|
| 1 | `itemQty`, `minusAction` + unit tests | implementer-sonnet | reviewer-opus | Pure, fully specified |
| 2 | Menu/home stepper: markup, strings, host sync, "−", focus, e2e, docs | implementer-sonnet | reviewer-opus | Specified; follows existing host pattern |
| 3 | Dish dialog stepper + e2e | implementer-sonnet | reviewer-opus | Specified; consumes Tasks 1-2 |
| 4 | `npm run ci`, Lighthouse, `check:ga`, phone check on the branch preview, merge, push | Opus 5.5 (main) | — | Acceptance, needs browser and judgment |
| Final | Branch review | — | reviewer-opus | Lab rule |

Main session: Opus 5.5 (orchestrates).

## Global Constraints

- Client code never imports the menu (`src/data/menu.ts`); `quote-line.ts` stays menu-free.
- UI strings live in `messages/es.json` and `messages/en.json`, passed to client components as props; no
  `useTranslations` in client components.
- Stepper and "Agregar" button have the same width (`w-[8.25rem]`, content centered) so swapping shifts nothing;
  touch targets ≥ 44px (`min-h-11`, each stepper button `min-w-11`).
- Stepper look: `bg-green-900 text-cream-50`, rounded-full, no border (so its height equals the button's, 44px); focus ring as the existing
  button (`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid`, cream-50 inside the
  filled stepper so it stays visible).
- No new GA4 event; "+" keeps `data-quote-location`, so `add_to_quote` is unchanged.
- Without JS: no button and no stepper (as today).
- Docs change in the same commit as code. English only in code and docs.

## Review Focus

1. Focus is never lost on a swap: after the first add (direct or via the picker) focus is on that control's "+";
   after the last "−" it is on "Agregar" (Task 2 and Task 3 tests).
2. Item with two lines (jugos en agua + en leche): "−" opens the quote panel and removes nothing (Task 2 test; dish
   dialog case in Task 3: the panel opens over the dish dialog and is usable).
3. Cart changed elsewhere (panel "+", "Quitar todo", reload): the menu steppers follow (Task 2 test).
4. 320px menu rows with steppers shown: no horizontal page scroll, name not overlapped (Task 2 test).
5. A dish visible in both a Favorites card and its open dish dialog: both show the same count (Task 3 test).

---

### Task 1: `itemQty` and `minusAction`

**Files:**
- Modify: `src/lib/quote-line.ts`
- Test: `tests/unit/quote-line.test.ts` (create)

**Interfaces:**
- Produces (in `src/lib/quote-line.ts`):
  ```ts
  export function itemQty(lines: QuoteLine[], itemId: string): number; // sum of qty of the item's lines
  export type MinusAction = { kind: "none" } | { kind: "set"; key: string; qty: number } | { kind: "panel" };
  export function minusAction(lines: QuoteLine[], itemId: string): MinusAction;
  // 0 lines → none; exactly 1 line → set (that line's lineKey, qty - 1; 0 means remove); ≥ 2 lines → panel
  ```

- [ ] **Step 1: Write the failing tests:** `itemQty` → 0 for an empty list; 3 for lines `{itemId:"a",qty:1}`,
  `{itemId:"a",variant:"x",qty:2}`, `{itemId:"b",qty:5}` and item `"a"`. `minusAction`: none for an absent item;
  `{kind:"set", key:"a||", qty:1}` for one line `{itemId:"a",qty:2}`; `{kind:"set", key:"a|en agua|", qty:0}` for one
  line `{itemId:"a",variant:"en agua",qty:1}`; `{kind:"panel"}` for the two `"a"` lines above.
- [ ] **Step 2: Run** `npx vitest run tests/unit/quote-line.test.ts` → FAIL (not exported).
- [ ] **Step 3: Implement** both with doc comments.
- [ ] **Step 4: Run** the test → pass; `npm run typecheck`, `npm run lint`, `npm test` clean.
- [ ] **Step 5: Commit** `feat: itemQty and minusAction for the quote stepper`.

### Task 2: Menu and home stepper

**Files:**
- Modify: `src/components/quote/AddToQuoteButton.tsx`, `src/components/quote/QuoteAddHost.tsx`,
  `src/components/menu/MenuItemCard.tsx`, `src/components/menu/MenuItemRow.tsx`,
  `src/components/shared/DishCard.tsx`, `src/app/[locale]/menu/page.tsx`, `src/components/home/Favorites.tsx`,
  `messages/es.json`, `messages/en.json`, `docs/handoff.md`
- Test: `tests/e2e/quote.spec.ts` (new `describe("stepper")`; update existing cases that click "Agregar" twice)

**Interfaces:**
- Consumes: `itemQty`, `minusAction` (Task 1); `getLines`, `setQty`, `useQuoteLines` (`src/lib/quote-store.ts`);
  `openQuotePanel` (`src/lib/quote-ui.ts`).
- Produces:
  - `AddLabels` becomes `{ add; addAria; increase; decrease }` (`increase`/`decrease` are the existing
    `quote.increase` / `quote.decrease` templates with `{name}`, passed raw).
  - Markup contract (Task 3 reuses it): a wrapper `[data-quote-control="<itemId>"]` holding
    - the existing button `[data-quote-add][data-quote-location]` ("Agregar"), and
    - `[data-quote-stepper]` (`role="group"`, `hidden` on the server) with `button[data-quote-minus="<itemId>"]`
      (aria-label = decrease with name), `[data-quote-count]` (the number), and
      `button[data-quote-add="<itemId>"][data-quote-location]` (aria-label = increase with name).
  - `QuoteAddStrings` gains `removed` ("Quitado: {name}" / "Removed: {name}") and `inQuote`
    ("{name}: {count} en tu cotización" / "{name}: {count} in your quote"), new keys `quote.removed`,
    `quote.inQuote` in both message files.
  - `QuoteAddHost`: reads `useQuoteLines()`; after each change syncs every `[data-quote-control]` **not inside a
    `dialog`**: qty = `itemQty`; button `hidden` when qty > 0; stepper `hidden` when qty = 0; count text; group
    `aria-label` from `inQuote`. If the element that had focus gets hidden by the sync, focus its counterpart in
    the same control ("+" or "Agregar"); the picker's close handler must land on the visible counterpart too.
    Click delegation adds `[data-quote-minus]`: `minusAction(getLines(), id)` → `set`: `setQty` and announce
    `removed` in the same region logic as adds; `panel`: `openQuotePanel()`; `none`: nothing.

- [ ] **Step 1: Write the failing e2e tests** (`describe("stepper")`, 390x844 unless noted; wait for the host's
  `data-ready` as existing tests do):
  - `plain item: add, plus, minus back to Agregar`: on `/es/menu/` add a plain row item (no options) → its
    `[data-quote-stepper]` visible with count `1`, its "Agregar" hidden, focus on its "+"; click "+" → `2`, header
    cart count `2`; "−" twice → "Agregar" visible and focused; the status region last read "Quitado: <name>".
  - `two lines: minus opens the panel`: jugos naturales, add en agua and en leche via the picker → count `2`, and
    focus on "+" after the picker closes; "−" → quote panel open, still 2 lines.
  - `one option line: minus removes it`: jugos naturales en agua only → "−" → "Agregar" visible.
  - `follows the cart`: add an item on the menu, open the panel, click its increase there → after closing, menu count
    `2`; "Quitar todo" → "Agregar" back; add again and reload → stepper shows `1`.
  - `home Favorites`: on `/es/` add a Favorites dish → its card shows the stepper with `1`.
  - `320px rows`: at 320x640 add three row items → no horizontal page scroll; each row's name box does not overlap
    its stepper box.
  - `en labels`: on `/en/menu/` after one add, "+" has aria-label `One more <name>`, the group
    `<name>: 1 in your quote`.
- [ ] **Step 2: Run** `npm run build && npx playwright test tests/e2e/quote.spec.ts` → the new cases FAIL.
- [ ] **Step 3: Implement** per the Interfaces (markup, label plumbing through callers, strings, host sync, "−",
  focus handoff). Keep the existing `invisible`-until-hydrated behavior for the "Agregar" button.
- [ ] **Step 4: Run** `npm run build && npx playwright test tests/e2e/quote.spec.ts tests/e2e/menu.spec.ts
  tests/e2e/home.spec.ts tests/e2e/focus.spec.ts tests/e2e/site.spec.ts` → all pass; typecheck, lint, `npm test`
  clean.
- [ ] **Step 5: Docs.** `docs/handoff.md`: Done line (2026-12-16, spec path, one sentence; the "−" rule).
- [ ] **Step 6: Commit** `feat: quote stepper on menu and home dishes already in the quote`.

### Task 3: Dish dialog stepper

**Files:**
- Modify: `src/components/dish/DishDialog.tsx`, its callers `src/app/[locale]/menu/page.tsx` and
  `src/components/home/Favorites.tsx`
- Test: `tests/e2e/quote.spec.ts` (extend `describe("stepper")`)

**Interfaces:**
- Consumes: Task 2's markup contract and strings; `useQuoteLines`, `itemQty`.
- Produces: `DishDialog` props gain `increase`, `decrease`, `inQuote` (raw templates). It renders, for the open dish,
  "Agregar" when qty = 0 or the stepper when qty > 0 (React-rendered, not `hidden`-toggled), using the same
  data attributes so the host's delegation adds and handles "−". When its own swap removes the focused element,
  focus the counterpart ("+" after the first add, "Agregar" after the last removal).

- [ ] **Step 1: Write the failing e2e tests:**
  - `dish dialog: add shows the stepper and keeps focus`: open a Favorites dish dialog on `/es/` (390x844), click
    "Agregar" → stepper count `1` in the dialog, focus on its "+"; close → the card's stepper shows `1`.
  - `dish dialog: two lines, minus opens the panel over the dialog`: on `/es/menu/` (390x844) open the
    `chuleta-de-cerdo-a-la-parrilla-o-empanizada` photo card's dialog, add it twice choosing two different options in
    the picker → dialog count `2`; click the dialog's "−" → the quote panel is visible over the dish dialog, its first
    "Uno menos de …" button is clickable (click it → panel shows a quantity change), and the dish dialog's count
    follows (`1`) after the panel closes.
  - `dish dialog: last minus returns to Agregar with focus`: plain photo dish, add once in the dialog, "−" → the
    dialog shows "Agregar", focused.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm run build && npx playwright test tests/e2e/quote.spec.ts tests/e2e/dish.spec.ts
  tests/e2e/focus.spec.ts` → pass; typecheck, lint, `npm test` clean.
- [ ] **Step 5: Commit** `feat: quote stepper in the dish dialog`.

### Task 4: Acceptance and merge (Opus 5.5)

- [ ] `npm run ci` green; `CHROME_PATH=/usr/bin/google-chrome npx lhci autorun` budgets met (CLS); `npm run check:ga`.
- [ ] Final reviewer-opus branch review; one fix wave; re-review.
- [ ] Push the branch; on its Cloudflare preview, the developer checks it on a phone.
- [ ] Merge into `main`, push; update handoff wording and the memory resume point.
