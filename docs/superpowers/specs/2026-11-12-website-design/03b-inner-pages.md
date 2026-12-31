# 03b. Inner pages

Continues [03-site-and-pages.md](03-site-and-pages.md). Every page here except the gallery starts with the interior page
header described there.

## Menu

Rules are in [04-menu.md](04-menu.md). Layout:

- Page header: H1 "Nuestro menú", the price note as its lead and the menu PDF link.
- Each category takes a section colour (cycled): its heading, a two-tone rule under it and the bottom edge of its photo
  cards.
- **Sticky category bar** under the header: horizontal scrolling chips, one per category. Tapping a chip scrolls to
  the section, and the chip for the section in view is highlighted. It works with JS off (plain anchor links). The
  highlight is progressive enhancement.
- Each category: H2 title, an optional terracotta note line (for example "Todos vienen con arroz, maduro y ensalada
  verde o fríjoles"), then **photo cards** for items that have an approved photo (3 per row on desktop; on mobile a
  horizontal card with a 104×92 thumbnail on the left), then a **text list** of the rest (name, short description,
  price aligned right, dotted separator; 2 columns on desktop, 1 on mobile).
- A "Favorito" tag on featured items.
- Tapping a photo card opens the dish dialog: full photo, price, description, delivery buttons and a call button
  ([2026-11-22-dish-dialog-design](../2026-11-22-dish-dialog-design/README.md)).
- The search box and the swipe hint are specified in the [menu-search design](../2026-11-15-menu-search-design/README.md).

## Weekly specials

Page header, then one framed card per weekday, Monday→Sunday, each in its section colour. Today's card is mango with a
"Hoy" badge and the page scrolls to it on load (client side). On a closed day (same rule as the
[open-now logic](#open-now-logic)) no card is marked and the page does not scroll. A tab left open follows New York
midnight: marks change, the page does not move. Each day shows the flyer image (from
`assets-inbox/especiales de la semana/`), the main special as HTML text, the alternative special when one exists, and
the price; the extra large soup and a menu button follow. The flyers have text baked in, so their `alt` must repeat that
text. Data is in [04-menu.md](04-menu.md). The owner chose to launch with these flyers as they are.

## Our story

Page header with the town drawing instead of the hills: eyebrow and title on its sky. Then the approved text and the
storefront photo, three "what to expect" house-front cards (Claude's call, wording reviewed by the owner: Comida casera
/ Ingredientes frescos / Atención cálida) and a green call-to-action band: Cómo llegar + Ver menú.

## Gallery

CSS columns (masonry, natural aspect ratio; see [dish-dialog design](../2026-11-22-dish-dialog-design/README.md)) of approved photos grouped by Comida, Bebidas, and El restaurante (the last only once photos exist). Tap
opens the larger image in a native `<dialog>`. No lightbox library. The images lazy-load.

## Visit us

Page header: title, address and the open-now badge (its line is reserved). Then two columns (stacked on phones). First:
hours table, the temporary special-hours notice (only on the days it applies, between the table and the happy hour card),
happy hour card, Cómo llegar and Llamar, the PhoneOrder block ("Pide por teléfono"; its first line is the
reservations-by-phone copy "**Reservas:** llámanos al (718) 672-3456." / "**Reservations:** call (718) 672-3456.", then
the delivery range line; see [menu-search design](../2026-11-15-menu-search-design/README.md) §5) with the 3 delivery app
buttons (open in a new tab), the events line with a catering link, and Instagram. Second: the framed storefront photo and
the click-to-load map. Transit info is left out until verified.

## Catering

`/es/catering/` and `/en/catering/`: page header with the title "Catering y pedidos grandes" / "Catering and large orders", an intro
(pickup at the restaurant only, no setup or service at the event), the lead time from
`restaurant.cateringLeadDays` (4 days) and a contact block (phone `tel:` link with `click_call`, email `mailto:`).
The contact block is always shown. The request form renders only when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set at
build time. The events line on the Visit page stays plain text, followed by a separate link "Catering y pedidos grandes" /
"Catering and large orders" (`visit.cateringLink`) to this page. The privacy page says so: the quote cart is saved
only in the browser and is sent to the restaurant only if attached to a catering inquiry. The catering form collects
name, phone, optional email, pickup date and time, approximate number of people, message and the attached quote; it
goes by email through Resend, Turnstile checks for bots, the site keeps no copy, and deletion requests go to
`restaurant.email` (rendered from data). After a successful request a short confirmation replaces the form; it takes
the focus and is scrolled, without animation, to the middle of the screen.

## Privacy

Page header with the title and lead, then short sections of text.

## Click-to-load map

To protect performance and privacy, no Google iframe loads by default. Show a static, styled card (sky and hills
drawing, a pin icon, the address) with a "Ver mapa" button. On click, swap in
`<iframe src="https://www.google.com/maps?q=<encoded name+address>&output=embed" loading="lazy">` (no API key). The
directions button never depends on the map.

## Open-now logic

The hours live in data. The client computes the status in `America/New_York` and shows one of: open (closes at X),
closing soon (60 min or less to close), or closed (opens at X, today or tomorrow). The server and static HTML render the plain
hours with no badge, to avoid a wrong cached status. The badge also follows the closed dates
(`restaurant.closedDates`, January 1) and the one-off hours in `restaurant.specialHours`.
