# Quote cart (2026-12-15)

Owner request: visitors build a cart from the menu and see a real quote (subtotal, tax, total) at the moment. No online
payment now; the visitor sends the quote to the restaurant. Online payment and WhatsApp come later and must not need a
rewrite of the cart.

## Intent

- The cart is for **catering quotes** (owner, 2026-12-15): a visitor planning an event or a large order knows the real
  cost, with the same numbers the restaurant's register will print, and sends the quote to `info@lanuevadelicia.com`.
- Someone ordering for now should call, not email (owner: "si van a pedir, mejor que se comuniquen en el momento").
  The panel offers "Llamar" next to the email button and says email is for catering.

Success: the quote total for any cart equals the register's receipt for the same items.

## Goals, non-goals, anti-goals

- Goals: add dishes from the menu, specials and dish dialog; change quantities; see subtotal, tax, cash total and card
  total; send the quote by email; keep the cart between visits.
- Non-goals (now): online payment, WhatsApp, accounts, a server, order status, delivery fee, any tip line or tip suggestion.
- Anti-goals: a quote that differs from the receipt; prices copied anywhere outside `src/data/`; a visitor thinking the
  order is placed when it is only a quote; collecting personal data the site does not need.

## Business facts (owner, 2026-12-15, and the receipt of 2026-12-13)

From the owner's receipt (check 124166: one Minibandeja $17.50):

| Line | Amount | Rule |
|---|---|---|
| Subtotal | $17.50 | sum of items |
| Sales tax | $1.56 | 8.875% of subtotal = 1.553, rounded **up** to the cent |
| Cash total | $19.06 | subtotal + tax |
| Credit card total | $19.83 | cash total + 4% of cash total (0.7624, rounded **up**) |
| Suggested gratuity | 20/22/24% on the receipt | of subtotal; not part of any total |

- To-go: **$0.50 extra per unit of every item**, drinks, desserts and extras included (owner, 2026-12-15: "en
  todo"). This explains the receipt: Minibandeja $17.00 + $0.50 to go =
  $17.50. The fee is taxed (it is in the taxed subtotal). Catering quotes are to go, so every unit carries it: a line of 3 juices adds $1.50.
  The panel shows it as one line "Para llevar ($0.50 c/u)" above the subtotal; unit prices stay the menu prices.
  Fact: `toGoFeePerItem` in `restaurant.ts`.
- Card surcharge: 4%, credit **and** debit (owner). Zelle pays the cash price (owner).
- Tip: the quote does not mention tips at all (owner, 2026-12-15: "no queremos que la gente se asuste"). The
  register suggests from 18%; that stays in the restaurant.
- Rates go in `src/data/restaurant.ts` as facts: `salesTaxRate` (8.875%) and `cardSurchargeRate` (4%).
- Rounding is inferred from one receipt. The pricing function rounds up each step and is unit-tested with this
  receipt as the golden case. Open: confirm with a second receipt with more items (see Open).

## Approaches

1. **Client-side cart, quote sent by email link (picked).** The cart lives in the browser (localStorage), prices come
   from `src/data/`, and "Send quote" opens the visitor's email app with a `mailto:` to `restaurant.email`, the body
   already written. Fits the static export; no server; a later channel (WhatsApp) or a "Pay" button plugs into the same
   cart.
2. Form posting to a server that emails the restaurant. Needs a backend now (Pages Function plus an email service) for
   no gain while there is no payment. Rejected.
3. A third-party online ordering system (Toast, Square, Uber Eats storefront). That is online selling, not quoting, and
   app prices differ from restaurant prices. Rejected.

Later, payment: a Cloudflare Pages Function recomputes the total from the menu data (never trusts the browser) and
asks the processor (Stripe or Square; the restaurant uses neither today) for a checkout link. Free tier is enough;
the cost is the processor fee per payment.

## Design

### Pricing

- Pure function in `src/lib/quote.ts`: input lines `{ itemId, variant?, flavor?, qty }`; output lines with unit price
  and line total, `toGoFee`, `subtotal` (items + to-go fee), `tax`, `cashTotal`, `cardSurcharge`, `cardTotal`. All math in integer cents.
- Prices are looked up from `menuItems` and `specials` at compute time; the stored cart holds ids and choices only,
  never prices. A stored line whose item or choice no longer exists is dropped on load.

### Choices on an item

`MenuOption`s split in two:
- **Price variants:** the item's own `price` (if any) plus every option with a price. Example: `mazamorra-con-panela`
  is $8, or "Con bocadillo" $8.50. If there are 2 or more variants the visitor picks one.
- **Flavors:** options without a price (juice flavors, "a la parrilla o empanizada" style choices). If present the
  visitor picks one; it does not change the price. Example: `jugos-naturales` picks a flavor and "En leche" $7 /
  "En agua" $6.
- Every item resolves to a price (checked today: all 139 items have one). A unit test keeps it that way.
- Items with no options are added in one tap. Items with choices open a small chooser (in the dish dialog when it is
  open, otherwise a compact popover/dialog) before adding.

### Specials

Every day's main dish can be added from its card on `/specials/` (all seven cards), and today's from the home
"Today's special", at that day's price (`specials.ts`). A catering order is often planned days ahead, so no "today"
check is needed. Cart line key: `special-<isoWeekday>`; the line reads "Especial del sábado: …". A saved special line
is kept and repriced from `specials.ts` on load like any other line. The alternative has no fixed price and cannot be
added; its existing note stays. (Claude's call.)

### Where "Add" appears

- Menu rows and photo cards on `/menu/` (both text rows and photo cards), home Favorites cards, the dish dialog,
  special day cards.
- Add buttons need JavaScript; without JS they are not rendered (the menu stays as it is today).
- After adding: the cart count updates and a short polite live-region message ("Agregado: Bandeja paisa") is
  announced; the panel does not open by itself.

### Cart access

- Header (lg and up): a cart button with item count, next to the existing actions.
- Mobile bottom bar (below lg): a fourth cell "Cotización" with the count badge. Grid changes from 3 to 4 cells; the
  Directions cell stays primary.
- The button is always visible, with the count hidden at 0, so the feature is discoverable. (Claude's call.)

### Quote panel

Native `<dialog>`: a side drawer on lg, a full-screen sheet below lg. Focus trap, Escape and close button, focus
returns to the opener (same pattern as the dish dialog).

```
Tu cotización (3)                                  [X]
Bandeja paisa                 2 × $18.99   [−] [+]
Jugos naturales · Mora · En agua  1 × $6.00 [−] [+]
                                    Quitar todo
Para llevar ($0.50 c/u)                      $1.50
Subtotal                                    $45.48
Impuesto NY 8.875%                           $3.91
Total en efectivo o Zelle                   $47.89
Total con tarjeta (crédito o débito, +4%)   $49.81
[Nombre (opcional)] [Teléfono (opcional)]
[Nota: para recoger a las 6 p.m., sin cebolla...]
[ Enviar cotización por correo ]  [ Copiar ]
Es una cotización, no un pedido. El restaurante la confirma.
Precios del restaurante; en las apps de domicilio son otros. No incluye domicilio.
```
(Prices in the sketch are examples, not computed.)

- Quantity 1 to 99; "−" at 1 removes the line.
- When the cart has a cocktail: a note "En happy hour los cócteles cuestan $8" using `restaurant.happyHourCocktailPrice`
  and the happy hour windows already in messages. The quote uses the regular price.
- Empty state: a line and a link to `/menu/`.

### Sending (channel interface)

- `src/lib/quote-message.ts` builds the plain-text quote from the computed quote plus name, phone and note. Channels
  take that text: `emailHref(text)` today (`mailto:` to `restaurant.email`, subject "Cotización — {name or date}"),
  `whatsappHref(text)` later.
- Body language: the page locale. In English, each item also shows its Spanish name in parentheses so staff recognize
  it. (Claude's call.)
- "Copiar" copies the same text to the clipboard (fallback for visitors without an email app, and long carts where a
  `mailto:` URL gets too long). If the encoded `mailto:` exceeds ~1800 characters, the email button stays but the body
  is shortened to a line asking to paste the copied quote, and "Copiar" runs first. (Claude's call; the builder may
  pick a cleaner fallback.)
- Sending does not clear the cart.

### Storage and privacy

- localStorage key `lnd-quote-v1`: `{ version: 1, lines: [...] }`. Name, phone and note are **not** stored.
- The privacy page gets one paragraph: the cart is saved only in the visitor's browser; nothing is sent until they
  send the email themselves.

### Analytics (spec 08)

New typed events in `src/lib/analytics.ts`:
- `add_to_quote`: `{ item_id, location }` with `location` one of `menu`, `dish`, `specials`, `home`.
- `send_quote`: `{ method: "email" | "copy", lines }` (`lines` as a string count).
No prices or personal data in events.

### Strings and facts

- All UI strings in `messages/es.json` and `messages/en.json`; client components receive them as props (project rule).
- Tax and surcharge rates only in `restaurant.ts`; labels format them ("8.875%", "4%") from the data.

## Testing

- Unit: pricing golden receipt (one `mini-bandeja-paisa`: $17.00 + $0.50 to go = $17.50 → $1.56, $19.06, $19.83); multi-item and rounding cases; every menu item
  resolves to a price; variants and flavors split; stale cart lines dropped; message text in es and en; `mailto:`
  encoding and length fallback.
- E2E (Playwright, both locales): add a plain item, add an item with choices, change quantity, totals shown, email link
  `href` contains the lines and totals, cart survives reload, panel keyboard flow (open, Escape, focus return), bottom
  bar has 4 cells below lg, no add buttons without JS.
- Lighthouse CI budgets keep passing; the cart code loads as a client island, not on every server component.

## Left to the builder

Component split and file names beyond those named above, chooser UI details, icons (lucide), exact copy within the
tone of `messages/`, the long-`mailto:` fallback mechanics.

## Email channel

`info@lanuevadelicia.com` becomes visible in the quote panel (until now only on the privacy page). It is a Hostinger
Starter Business Email, a separate product from the old web hosting, so it survives that hosting's expiry; the domain
auto-renews 2027-03-17 (owner's account screen, 2026-12-15).

## Open (owner)

- Confirm the rounding with a second receipt that has 3 or more items (the first had one item).
- Card networks generally restrict surcharges on debit cards, and New York requires showing the card price when a
  surcharge applies. The site shows what the restaurant charges; the owner should confirm with their card processor.
  Not legal advice.
