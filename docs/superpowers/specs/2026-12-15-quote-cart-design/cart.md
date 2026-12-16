# Cart and pricing

Part of [Quote cart and catering inquiries](README.md).

## Business facts (owner, 2026-12-15, and the receipt of 2026-12-13)

From the owner's receipt (check 124166: one Minibandeja, to go):

| Line | Amount | Rule |
|---|---|---|
| Item | $17.50 | menu $17.00 + $0.50 to go |
| Subtotal | $17.50 | items + to-go fees |
| Sales tax | $1.56 | 8.875% of subtotal = 1.553, rounded **up** to the cent |
| Cash total | $19.06 | subtotal + tax |
| Credit card total | $19.83 | cash total + 4% of cash total (0.7624, rounded **up**) |

- **To go: $0.50 extra per unit of every item**, drinks, desserts and extras included (owner: "en todo"). The fee is
  taxed at the register. **The quote does not add it** (owner, 2026-12-15): it shows a note "Los pedidos para llevar
  tienen un adicional de $0.50 por producto." The totals are for the menu prices only.
- **Card surcharge: 4%**, credit and debit (owner). **Zelle pays the cash price** (owner).
- **No tips** anywhere in the quote (owner: "no queremos que la gente se asuste").
- New facts in `src/data/restaurant.ts`: `pricing.salesTaxPer100k` (8875), `pricing.cardSurchargePer100k` (4000), `pricing.toGoFeeCents` (50, used only in the note).
  Store them so integer-cent math is exact (for example basis points or cents); the builder picks the representation.
- Rounding is inferred from one receipt: each step rounds up to the cent. Open: confirm with a second receipt.

## Pricing

- Pure function in `src/lib/quote.ts`: input lines `{ itemId, variant?, flavor?, qty }`; output lines with unit price
  and line total, `subtotal`, `tax`, `cashTotal`, `cardSurcharge`, `cardTotal`. All math in integer cents.
- Prices are looked up from `menuItems` at compute time; the stored cart holds ids and choices only, never prices. A
  stored line whose item or choice no longer exists is dropped on load.
- The catering Function reuses this function to recompute the quote it emails (see
  [catering-form.md](catering-form.md)), so it must not depend on the DOM or on Next.js.

## Choices on an item

`MenuOption`s split in two:
- **Price variants:** the item's own `price` (if any) plus every option with a price. Example: `mazamorra-con-panela`
  is $8, or "Con bocadillo" $8.50. With 2 or more variants the visitor picks one.
- **Flavors:** options without a price. If present the visitor picks one; it does not change the price. Example:
  `jugos-naturales` picks a flavor and "En leche" $7 / "En agua" $6.
- Every item resolves to a price (checked 2026-12-15: all 139 items have one). A unit test keeps it that way.
- Items with no options are added in one tap. Items with choices open a small chooser before adding (inside the dish
  dialog when it is open).

## Where "Add" appears

- `/menu/` text rows and photo cards, home Favorites cards, the dish dialog. Not on daily specials (owner).
- Add buttons need JavaScript; without JS they are not rendered (the menu stays as today).
- A menu item with `quote: false` gets no add button anywhere and is dropped from carts and from the Pages Function's
  recomputed quote. Set on `sopa-grande-adicional` (it only goes with a daily special, and specials are not in the
  quote). Owner request 2026-12-16.
- After adding: the count updates and a polite live region announces "Agregado: Bandeja paisa"; the panel does not open
  by itself.

## Cart access

- Header (lg and up): an icon-only cart button (shopping bag) with the item count; its name is in `aria-label`.
  Changed 2026-12-16 (owner): with the "Tu cotización" label at xl the 1152px header row overflowed by ~60px and the
  button overlapped "EN" and the phone. The language switch, cart button and phone link do not shrink, and the cart
  button has extra horizontal margin so it reads as its own control. Rejected: a tighter nav (breaks on the next nav
  item) and a wider header (no longer aligned with the page content).
- Mobile bottom bar (below lg): a fourth cell "Cotización" with the count badge; Directions stays the primary cell.
- Always visible, count hidden at 0. (Claude's call.)

## Quote panel

Native `<dialog>`: side drawer on lg, full-screen sheet below lg; Escape, close button, focus returns to the opener
(dish dialog pattern).

```
Tu cotización (3)                                  [X]
Bandeja paisa                 2 × $18.99   [−] [+]
Jugos naturales · Mora · En agua  1 × $6.00 [−] [+] Quitar
[Quitar todo]
Subtotal                                    $43.98
Impuesto NY 8.875%                           $3.91
Total en efectivo o Zelle                   $47.89
Total con tarjeta (crédito o débito, +4%)   $49.81
Los pedidos para llevar tienen un adicional de $0.50 por producto.
Es una cotización, no un pedido.
Precios del restaurante; en las apps de domicilio son otros.
[ Llamar para pedir ahora ]
[ Consulta de catering o pedido grande → ]
```
(Item prices in the sketch are examples.)

- Quantity 1 to 99; "−" at 1 removes the line. Each line also has a "Quitar" button (aria-label "Quitar {name}"), and
  one "Quitar todo" button below the lines empties the cart.
- With a cocktail in the cart: a note that cocktails cost `restaurant.happyHourCocktailPrice` during happy hour (price only;
  the windows are on the hours table). The quote uses the regular price.
- "Llamar" is a `tel:` `TrackedLink` (`click_call`, location `quote`). "Consulta de catering" goes to `/catering/`,
  where the cart is attached to the form.
- Empty state: a line and a link to `/menu/`.

## Storage and privacy

- localStorage key `lnd-quote-v1`: `{ version: 1, lines: [...] }`. Only item ids, choices and quantities.
- Privacy page: the cart is saved only in the visitor's browser (form data: see catering-form.md).

## Analytics (spec 08)

- New `TrackLocation` value `quote`.
- `add_to_quote`: `{ item_id, location }`, location `menu`, `dish` or `home`.
- No prices or personal data in events.

## Strings

All UI strings in `messages/es.json` and `messages/en.json`; client components receive them as props (project rule).
Rates are formatted from `restaurant.ts` ("8.875%", "4%", "$0.50"), never typed in messages.

## Testing

- Unit: receipt rounding (an item at $17.50 → $1.56, $19.06, $19.83); one `mini-bandeja-paisa` → $17.00, $1.51,
  $18.51, $19.26; multi-item and
  rounding cases; every menu item resolves to a price; variants and flavors split; stale lines dropped.
- E2E (both locales): add a plain item, add an item with choices, change quantity, totals, reload keeps the cart, panel
  keyboard flow, bottom bar has 4 cells below lg, no add buttons without JS.
- Lighthouse CI budgets keep passing; cart code is a client island.

## Left to the builder

Component split and file names beyond those named, chooser UI, icons (lucide), copy within the tone of `messages/`.
