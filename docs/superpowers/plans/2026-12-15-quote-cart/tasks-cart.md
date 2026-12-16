# Tasks 1 to 4: cart

Part of [the plan](README.md). Spec: [cart.md](../../specs/2026-12-15-quote-cart-design/cart.md).

## Task 1: pricing facts and `quote.ts`

**Files:**
- Modify: `src/types/content.ts` (`Restaurant`), `src/data/restaurant.ts`
- Create: `src/lib/quote.ts`, `tests/unit/quote.test.ts`
- Docs: spec `2026-11-12-website-design/02-business-facts.md` (new rows: tax, card surcharge, to-go fee (note only), catering
  lead days, source "owner + receipt 2026-12-13")

**Interfaces (produces):**
```ts
// Restaurant gains (exact values):
pricing: { salesTaxPer100k: 8875; cardSurchargePer100k: 4000; toGoFeeCents: 50 }; // typed as number; toGoFeeCents only feeds the note
cateringLeadDays: number; // 4
// restaurant.siteUrl must not throw where `process` is undefined (Pages Function):
// siteUrl: (typeof process !== "undefined" && process.env.NEXT_PUBLIC_SITE_URL) || "https://lanuevadelicia.com"

// src/lib/quote.ts (no React, no DOM, no Next imports; imports @/data/menu and @/data/restaurant only)
export type QuoteLine = { itemId: string; variant?: string; flavor?: string; qty: number };
// variant = label.es of a priced option (absent = the item's own price); flavor = label.es of an unpriced option
export type Variant = { key?: string; label?: L10n; cents: number };
export type ItemChoices = { variants: Variant[]; flavors: { key: string; label: L10n }[] };
export type PricedLine = QuoteLine & { key: string; item: MenuItem; variantLabel?: L10n; flavorLabel?: L10n;
  unitCents: number; totalCents: number };
export type Quote = { lines: PricedLine[]; units: number;
  subtotalCents: number; taxCents: number; cashTotalCents: number; cardSurchargeCents: number; cardTotalCents: number };
export function toCents(price: number): number;            // Math.round(price * 100)
export function itemChoices(item: MenuItem): ItemChoices;  // base price first (if any), then priced options in order
export function lineKey(l: Pick<QuoteLine, "itemId" | "variant" | "flavor">): string; // `${itemId}|${variant ?? ""}|${flavor ?? ""}`
export function resolveLine(l: QuoteLine, items?: MenuItem[]): PricedLine | null;
export function computeQuote(lines: QuoteLine[], items?: MenuItem[]): Quote; // default items = menuItems
export function formatCents(c: number): string;            // 1750 -> "$17.50", 600 -> "$6.00", 0 -> "$0.00"
export function formatPercent(per100k: number): string;    // 8875 -> "8.875%", 4000 -> "4%"
```

`resolveLine` returns null when: item id unknown; `qty` not an integer in 1..99; `variant` given but not a priced
option; `variant` absent and the item has no own price; item has 2+ variants and none fits; item has flavors and
`flavor` is missing or not one of them; `flavor` given on an item without flavors. `computeQuote` drops null lines
and merges nothing (merging is the store's job).

Rounding (integer math, up to the cent):
```ts
const ceilDiv = (a: number, b: number) => Math.floor((a + b - 1) / b);
tax = ceilDiv(subtotal * pricing.salesTaxPer100k, 100000);
surcharge = ceilDiv(cash * pricing.cardSurchargePer100k, 100000);
```

- [ ] **Step 1: failing tests** in `tests/unit/quote.test.ts`:
  - `receipt rounding`: fake item at $17.50 ×1 (pass `items`) → `subtotalCents 1750`, `taxCents 156`,
    `cashTotalCents 1906`, `cardSurchargeCents 77`, `cardTotalCents 1983` (the register receipt of 2026-12-13).
  - `mini bandeja`: `computeQuote([{ itemId: "mini-bandeja-paisa", qty: 1 }])` → subtotal 1700, tax 151 (150.875
    up), cash 1851, surcharge 75 (74.04 up), card 1926. No to-go fee is added.
  - `multi line`: mini-bandeja ×1 + `{ itemId: "jugos-naturales", variant: "En agua", flavor: "Mango-guayaba", qty: 3 }`
    → subtotal 3500, tax 311 (310.625 up), cash 3811, surcharge 153 (152.44 up), card 3964, `units` 4.
  - `exact not bumped`: fake $8 item ×1 → subtotal 800, tax 71 (exact), cash 871, surcharge 35 (34.84 up), card 906.
  - `large cart`: 60 lines of distinct fake items at $12.99 ×99 → `subtotalCents` = 60 × 99 × 1299 and the
    tax/surcharge rules hold (compare with the formula).
  - `every menu item resolves`: for every `menuItems` item, with its first variant and first flavor, `resolveLine`
    is not null and `unitCents > 0`.
  - `choices`: `itemChoices(mazamorra-con-panela)` variants `[800 (no key), 850 "Con bocadillo"]`, no flavors;
    `jugos-naturales` variants `["En leche" 700, "En agua" 600]`, 5 flavors; `mini-bandeja-paisa` one variant, none.
  - `rejects`: unknown id, qty 0, qty 100, qty 1.5, jugos without flavor, jugos without variant, unknown variant,
    flavor on mini-bandeja → `resolveLine` null; `computeQuote` of only bad lines → all totals 0.
  - `formatCents` / `formatPercent` values above.
- [ ] **Step 2:** `npx vitest run tests/unit/quote.test.ts` → FAIL (module missing).
- [ ] **Step 3:** add the facts and types, the `siteUrl` guard, implement `quote.ts`.
- [ ] **Step 4:** `npx vitest run tests/unit/quote.test.ts tests/unit/data.test.ts` → PASS; `npm run typecheck` → PASS.
- [ ] **Step 5:** commit `feat: pricing facts and quote computation` (with spec 02 rows).

## Task 2: cart store

**Files:** Create `src/lib/quote-store.ts`, `tests/unit/quote-store.test.ts`.

**Interfaces:** consumes `QuoteLine`, `lineKey` (Task 1). Produces:
```ts
export const QUOTE_STORAGE_KEY = "lnd-quote-v1";       // value: JSON { version: 1, lines: QuoteLine[] }
export function parseStored(raw: string | null): QuoteLine[]; // shape check only (no menu import): drops entries
//   without string itemId or with qty not an integer 1..99; bad JSON or version !== 1 -> []
export function getLines(): QuoteLine[];                // cached snapshot (same array until a change)
export function subscribe(cb: () => void): () => void;  // also fires on window "storage" events for the key
export function addLine(l: Omit<QuoteLine, "qty">, qty?: number): void; // merges by lineKey, caps at 99
export function setQty(key: string, qty: number): void; // <= 0 removes; > 99 caps at 99
export function replaceLines(lines: QuoteLine[]): void; // used by the panel to prune lines computeQuote dropped
export function clearLines(): void;
export function useQuoteLines(): QuoteLine[];           // useSyncExternalStore; server snapshot = [] (constant)
export function useQuoteCount(): number;                // sum of qty
```
The module must not import `@/data/menu` (it loads on every page). Storage access is wrapped in try/catch
(private mode, quota): failures keep the in-memory state.

- [ ] **Step 1: failing tests** (stub `globalThis.localStorage` with a Map-backed object and `globalThis.window` with
  an `EventTarget` per test; reset the module with `vi.resetModules()`):
  - `parseStored`: `null`, `"{"`, `{"version":2,...}` → `[]`; mixed valid/invalid entries keep only valid ones.
  - `addLine` twice with the same choices → one line qty 2; with another flavor → two lines; qty capped at 99.
  - `setQty(key, 0)` removes; `setQty(key, 500)` → 99; changes are written to localStorage under the key.
  - `storage event`: write a new value to the stub, dispatch `new StorageEvent("storage", { key: QUOTE_STORAGE_KEY })`
    (or an `Event` with `key` set) → subscriber called and `getLines()` returns the new lines.
  - `getLines` returns the same array reference until a change (required by `useSyncExternalStore`).
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** `npx vitest run tests/unit/quote-store.test.ts` → PASS.
- [ ] **Step 5:** commit `feat: quote cart store`.

## Task 3: add buttons and choice picker

**Files:**
- Create: `src/components/quote/AddToQuoteButton.tsx` (server), `src/components/quote/QuoteAddHost.tsx` (client),
  `src/lib/quote-display.ts`, `tests/unit/quote-display.test.ts`, `tests/e2e/quote.spec.ts`
- Modify: `src/components/menu/MenuItemRow.tsx`, `MenuItemCard.tsx`, `src/components/shared/DishCard.tsx`,
  `src/components/dish/DishDialog.tsx`, `src/app/[locale]/menu/page.tsx`, `src/components/home/Favorites.tsx`,
  `src/lib/analytics.ts`, `messages/*.json`, spec 08 (event table)

**Interfaces:** consumes `itemChoices`, `formatCents`, `toCents` (Task 1), `addLine` (Task 2). Produces:
```ts
// src/lib/quote-display.ts (server-safe)
export type AddableItem = { id: string; name: string; variants: { key?: string; label?: string; price: string }[];
  flavors: { key: string; label: string }[] };
export function toAddable(item: MenuItem, locale: Locale): AddableItem;
// AddToQuoteButton: <button type="button" hidden data-quote-add={item.id} data-quote-location={location}
//   aria-label={label with {name}}>  location: "menu" | "home" | "dish"
// QuoteAddHost props: { items: AddableItem[]; strings: QuoteAddStrings } ; sets data-ready on its root when wired
// analytics: add_to_quote: { item_id: string; location: "menu" | "home" | "dish" }
```

Behavior:
- `QuoteAddHost` (one per page: menu page and home Favorites) on mount removes `hidden` from every
  `[data-quote-add]` and listens for clicks (delegation, same guards as `DishDialog`). An item with one variant and no
  flavors is added at once; otherwise it opens its own native `<dialog>` picker: a radio group for variants (label +
  price) when there are 2+, a radio group for flavors when present, first option preselected, "Agregar" / "Cancelar".
  The picker opens on top of the dish dialog when clicked from there.
- After adding: `addLine`, `track("add_to_quote", …)`, and a polite live region (`role="status"`) in the host says
  `added` with the name ("Agregado: Mini Bandeja Paisa" / "Added: Mini Bandeja Paisa").
- Button look: small secondary button with a `Plus` icon and the text `add`; in `MenuItemCard` and `DishCard` it sits
  above the stretched link (`relative z-10`). In `MenuItemRow` it sits under the price, right-aligned.
- `DishDialog` gets an optional `addLabel?: string`; when set it renders a visible `data-quote-add={dish.id}`
  `data-quote-location="dish"` button after the price (no `hidden`: the dialog only exists with JS).

Messages, namespace `quote` (es / en): `add` "Agregar" / "Add"; `addAria` "Agregar {name} a la cotización" / "Add
{name} to the quote"; `added` "Agregado: {name}" / "Added: {name}"; `choose` "Elige una opción" / "Choose an option";
`size` "Tamaño" / "Size"; `flavor` "Sabor" / "Flavor"; `cancel` "Cancelar" / "Cancel".

- [ ] **Step 1: failing tests:** unit `toAddable` (mazamorra: 2 variants with prices "$8.00", "$8.50"; jugos: 2
  variants, 5 flavors; es/en names). E2E in `tests/e2e/quote.spec.ts` (wait for `[data-quote-host][data-ready]`):
  `add buttons hidden without JS` (`javaScriptEnabled: false` → 0 visible `[data-quote-add]`); `add plain item`
  (menu row "Mini Bandeja Paisa" → status text "Agregado: Mini Bandeja Paisa", localStorage key has qty 1);
  `add with choices` (jugos → picker → pick "En agua" + "Mango-guayaba" → stored line has both); `add from dish
  dialog` (open a photo card dish, click its add button → stored).
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** `npm run build && npx playwright test
  tests/e2e/quote.spec.ts tests/e2e/dish.spec.ts tests/e2e/menu.spec.ts` → PASS; `npm test` → PASS.
- [ ] **Step 5:** commit `feat: add to quote buttons and choice picker`.

## Task 4: cart button and quote panel

**Files:**
- Create: `src/components/quote/QuoteButton.tsx` (client), `src/components/quote/QuotePanelHost.tsx` (client),
  `src/components/quote/QuotePanel.tsx` (client, loaded with `import()` on first open), `src/lib/quote-ui.ts`
- Modify: `src/components/layout/Header.tsx`, `MobileActionBar.tsx`, `src/app/[locale]/layout.tsx`,
  `src/lib/analytics.ts` (`TrackLocation` + `"quote"`), `messages/*.json`, `tests/e2e/quote.spec.ts`,
  `tests/e2e/site.spec.ts` (bottom bar cell count), spec 03 (layout chrome) and 08

**Interfaces:** consumes `useQuoteLines`, `useQuoteCount`, `setQty`, `clearLines`, `replaceLines` (Task 2),
`computeQuote`, `formatCents`, `formatPercent`, `restaurant.pricing` (Task 1). Produces:
```ts
// src/lib/quote-ui.ts
export function openQuotePanel(): void;               // dispatches window event "lnd:quote-open"
export const QUOTE_OPEN_EVENT = "lnd:quote-open";
// QuoteButton props: { label: string; countOne: string; countOther: string /* "{count} producto(s)" */; variant: "header" | "bar" }
// QuotePanelHost props: { strings: QuotePanelStrings; locale: Locale } (mounted once in the locale layout)
```

Behavior:
- Header (lg+): `QuoteButton variant="header"` (icon `ShoppingBag`, text `title`, badge with the count when > 0)
  before the phone link. Bottom bar: 4 cells `grid-cols-[1fr_1.3fr_1fr_1fr]`: Menu, Directions (primary), Call,
  `QuoteButton variant="bar"` (label `bar`). The button renders before hydration (count hidden at 0); clicking it
  before hydration does nothing harmful.
- `QuotePanelHost` listens for `QUOTE_OPEN_EVENT`, imports `QuotePanel` on first open and shows it as a native modal
  `<dialog>` (right drawer `lg:ml-auto lg:h-full lg:w-[28rem]`, full screen below lg). Close button, Escape,
  backdrop click; focus returns to the opener.
- On open, `computeQuote(lines)`; if it dropped lines, `replaceLines(quote.lines without priced fields)`.
- Content, top to bottom (strings below): title with count; each line: name, variant and flavor labels joined by
  " · ", `qty × unit`, line total, − / + buttons (aria labels), `removeAll` button; subtotal; tax with `formatPercent`; cash total; card total with the percent; the `toGo` note with `formatCents(pricing.toGoFeeCents)`;
  cocktail note when any line's item has category `cocteles` (price from `restaurant.happyHourCocktailPrice`); the
  two disclaimers; `TrackedLink` `tel:` "Llamar para pedir ahora" (`click_call`, location `quote`); link
  `/${locale}/catering/` "Consulta de catering o pedido grande". Empty state: `empty` and a link to the menu.

Messages, namespace `quote` (add to Task 3's): `title` "Tu cotización" / "Your quote"; `bar` "Cotización" / "Quote";
`count` "{count} productos" / "{count} items"; `close` "Cerrar" / "Close"; `increase` "Uno más de {name}" / "One more
{name}"; `decrease` "Uno menos de {name}" / "One less {name}"; `removeAll` "Quitar todo" / "Remove all"; `toGo` "Los
pedidos para llevar tienen un adicional de {fee} por producto." / "To-go orders have an extra {fee} per item."; `subtotal` "Subtotal"; `tax` "Impuesto NY {rate}" / "NY sales tax {rate}";
`cash` "Total en efectivo o Zelle" / "Total, cash or Zelle"; `card` "Total con tarjeta (crédito o débito, +{rate})" /
"Total by card (credit or debit, +{rate})"; `cocktails` "En happy hour los cócteles cuestan {price}." / "Cocktails
are {price} during happy hour."; `notOrder` "Es una cotización, no un pedido." / "This is a quote, not an order.";
`appPrices` "Precios del restaurante; en las apps de domicilio son otros." / "Restaurant prices; delivery apps
differ."; `call` "Llamar para pedir ahora" / "Call to order now"; `catering` "Consulta de catering o pedido grande" /
"Catering or large order inquiry"; `empty` "Tu cotización está vacía." / "Your quote is empty."; `seeMenu` "Ver el
menú" / "See the menu".

- [ ] **Step 1: failing e2e** in `tests/e2e/quote.spec.ts`: `panel totals` (add mini-bandeja, open panel from the
  header at 1280px → "$17.00", "$1.51", "$18.51", "$19.26" and the to-go note with "$0.50" visible); `quantity` (+ → qty 2, totals update; − twice →
  line gone, empty state); `persists` (reload → count badge 1); `stale line` (set localStorage to a valid line plus
  `{itemId:"no-such",qty:1}` before load → panel shows 1 line, storage pruned); `keyboard` (open with Enter, Escape
  closes, focus back on the button); `bottom bar` at 390px has 4 cells and opens the panel; `en` labels on `/en/`.
  Update the bottom bar test in `site.spec.ts` to 4 cells.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** `npm run build && npx playwright test` → PASS;
  `CHROME_PATH=/usr/bin/google-chrome npx lhci autorun` → PASS (the panel code is not in the initial bundle).
- [ ] **Step 5:** commit `feat: quote button and panel`.

## Task 9: header cart button icon-only, no overlap (added 2026-12-16)

Found on the preview: at 1280px and 1440px the header row (`max-w-6xl`, 1152px inner) has no room for the
"Tu cotización" label (`hidden xl:inline`); the button shrinks to `min-w-11` while its content overflows, so the
label runs under the phone icon and the bag touches "EN". The current 1024px test misses it because it compares the
shrunken boxes. Spec: `cart.md` "Cart access".

**Files:**
- Modify: `src/components/quote/QuoteButton.tsx` (header variant only)
- Modify: `src/components/layout/Header.tsx` (language-switch wrapper and phone link)
- Test: `tests/e2e/quote.spec.ts` (the `header at 1024px` describe block, ~line 187)

- [x] **Step 1: Write the failing test.** Replace the `header at 1024px ${path}` describe with one per width in
  `[1024, 1280, 1440]` and path in `["/es/", "/en/"]`, named `header at ${width}px ${path}`. Keep the existing
  assertions and add:
  - `header.getByTestId("lang-switch")` to the boxes compared for overlap (with the quote button, tel link,
    directions link and nav).
  - For each control (lang switch, quote button, tel link, directions link):
    `expect(await c.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)` (content not overflowing).
  - The header quote button has no visible text: `await expect(header.locator("[data-quote-button]")).toHaveText(/^\d*$/)`
    (only the count badge, if any), and keeps `aria-label` starting with "Tu cotización" on `/es/` and the English
    `quote.title` on `/en/` (read it from `messages/en.json`).
- [x] **Step 2:** `npm run build && npx playwright test tests/e2e/quote.spec.ts -g "header at"` → the 1280 and 1440
  cases FAIL.
- [x] **Step 3: Implement.**
  - `QuoteButton` header variant: remove the `hidden xl:inline` label span; add `shrink-0` and `lg:mx-2`. Keep
    `lg:min-w-11`, `min-h-11`, the badge and `aria-label` as they are. Bar variant unchanged.
  - `Header.tsx`: add `shrink-0` to the `ml-auto flex items-center gap-1 lg:ml-0` wrapper and to the phone
    `TrackedLink` className. Nothing else.
- [x] **Step 4:** `npm run build && npx playwright test tests/e2e/quote.spec.ts tests/e2e/pages.spec.ts tests/e2e/chrome.spec.ts`
  → all pass; plus `npm run typecheck && npm run lint && npm test`.
- [x] **Step 5: Commit** `fix: header cart button icon-only so the header fits at xl` (stage the three files only).

## Task 10: `quote: false` items (added 2026-12-16)

Owner request: "Sopa grande adicional" (`sopa-grande-adicional`, `src/data/menu.ts` especiales) must not be addable;
it only goes with a daily special, and specials are not in the quote. Spec: `cart.md`, line after "Add buttons need
JavaScript".

**Files:**
- Modify: `src/types/content.ts` (`MenuItem`), `src/data/menu.ts`, `src/lib/quote.ts`, `src/lib/quote-display.ts`
- Test: `tests/unit/quote.test.ts`, `tests/unit/quote-display.test.ts`, one e2e assertion in `tests/e2e/quote.spec.ts`

**Interfaces:**
- `MenuItem.quote?: false`, with a doc comment: "false: never in the quote (no add button; dropped from carts and from
  the server's recomputed quote)".
- `isAddable(item)` returns false when `item.quote === false` (all UI gates already go through `isAddable`:
  AddToQuoteButton, Favorites, menu page, `src/lib/dish.ts`).
- `resolveLine` returns null for an item with `quote === false`, so `computeQuote` (browser and Pages Function) and
  `normalizeLines` (cart store) drop it.

- [ ] **Step 1: Failing tests.** Unit, with a fixture item `{ ..., price: 6, quote: false }` passed as `items`:
  `isAddable` → false; `resolveLine({ itemId, qty: 1 }, items)` → null; `computeQuote` with that line plus a normal
  line → only the normal line, subtotal = the normal line's cents; `normalizeLines` drops it. Plus one test on the real
  data: `isAddable(menuItems.find(i => i.id === "sopa-grande-adicional")!)` → false. E2E in `quote.spec.ts`: on
  `/es/menu/`, the row for "Sopa grande adicional" has no `[data-quote-add]` button.
- [ ] **Step 2:** `npm test` → the new unit tests FAIL.
- [ ] **Step 3: Implement** the interfaces above and set `quote: false` on `sopa-grande-adicional`.
- [ ] **Step 4:** `npm run ci` → passes.
- [ ] **Step 5: Commit** `feat: menu items can be left out of the quote (sopa grande adicional)` with the code, tests,
  and this plan/spec change.
