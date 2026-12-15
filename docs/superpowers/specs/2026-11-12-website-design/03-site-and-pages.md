# 03. Site and pages

## Sitemap and routes

Spanish is the default locale. Both locales use the same English path segments (Claude's call, so routing stays
simple in a static export). `trailingSlash: true`.

| Page | Spanish | English | MVP |
|------|---------|---------|-----|
| Home | `/es/` | `/en/` | yes |
| Menu | `/es/menu/` | `/en/menu/` | yes |
| Weekly specials | `/es/specials/` | `/en/specials/` | yes |
| Our story | `/es/our-story/` | `/en/our-story/` | yes |
| Gallery | `/es/gallery/` | `/en/gallery/` | yes (page kept; hidden from navigation and sitemap since 2026-11-15, see [menu-search design](../2026-11-15-menu-search-design/README.md)) |
| Visit us | `/es/visit/` | `/en/visit/` | yes |
| Privacy (GA4 disclosure) | `/es/privacy/` | `/en/privacy/` | yes (short page; Claude's call) |
| Catering and large orders | `/es/catering/` | `/en/catering/` | yes (added 2026-12-15; in the sitemap, see [catering form](../2026-12-15-quote-cart-design/catering-form.md)) |

`/` serves the Spanish home through a rewrite (200, via hosting rules; see [07-technical.md](07-technical.md) and [root-rewrite design](../2026-11-17-root-rewrite-design/README.md)): no redirect hop; the canonical URL of the home stays `/es/`. A single bilingual
404 page (real 404 status) links to Menu and Visit in both languages.

Nav labels (ES / EN): Inicio / Home (added 2026-11-17) · Menú / Menu · Especiales / Specials · Nuestra historia / Our story ·
Visítanos / Visit us · Catering / Catering (added 2026-12-15; in the desktop header only from 1280px, because 1024px has no room; the mobile nav and the footer always list it). (Galería / Gallery is hidden from navigation and sitemap since 2026-11-15, page kept; see
[menu-search design](../2026-11-15-menu-search-design/README.md).)

## Global elements

- **Header (desktop, 1024px and up):** dark green bar. Logo (left) → nav → language switch `ES | EN` (current locale bold) → quote button (bag icon, count badge; the text label shows from 1280px, below that the label is only the accessible name) → phone
  number as a `tel:` link → primary button "Cómo llegar". It sticks to the top on scroll and shrinks a little.
- **Header (mobile and tablet, below 1024px):** logo, language switch, and a menu button that opens a full-screen nav panel. No phone or
  directions in the header, because the bottom bar has them.
- **Mobile bottom bar (below 1024px, every page):** fixed, 4 cells: Menú (link to menu) · **Cómo llegar**
  (terracotta, slightly wider, the primary action) · Llamar (`tel:`) · Cotización (opens the quote panel). Icon above the label. Leave bottom padding so it
  never covers content; respect `env(safe-area-inset-bottom)`.
- **Quote panel:** a native modal `<dialog>` mounted once in the locale layout (right drawer at lg+, full screen below),
  opened from the header/bottom-bar quote button; its code loads on first open. See the
  [quote cart spec](../2026-12-15-quote-cart-design/cart.md).
- **Language switch:** links to the same page in the other locale (not to home).
- **Footer:** name, address, phone, hours, Instagram, the 3 delivery apps, privacy link, © year.

## Home (approved mockup `inicio-v1.html`)

In order:

1. **Hero:** full-width Bandeja Paisa photo with a dark gradient for legibility (left on desktop, bottom on mobile).
   H1 "El sabor de Colombia, cerca de ti." Supporting copy: "Comida casera, fresca y en su punto, con más de 30
   años en Jackson Heights. Ven a sentirte como en casa." Buttons: **Cómo llegar** (primary) and **Ver menú**
   (outline). A status line below: open-now badge ("Abierto ahora · cierra a las 9:00 p.m." / "Cerrado · abre
   mañana a las 9:00 a.m.") and "★ 4.4 en Google (450+ reseñas)". On mobile the buttons are not repeated in the hero
   (the bottom bar covers them), but the status line stays.
2. **Favorites of the house:** eyebrow "Los favoritos de la casa", H2 "Platos que nos piden una y otra vez", and 4
   cards with photo, name, short line and price: Bandeja Paisa ($23), Calentado con chuleta ($12.99, "Desayuno hasta
   la 1 p.m."), Arroz a la marinera ($28), Picada doble ($65, "Para compartir"). The list is driven by the `featured`
   flag in menu data. On mobile the cards scroll horizontally. Tapping a card opens the dish dialog (2026-11-22-dish-dialog-design). Link: "Ver el menú completo →".
3. **Today's special:** sand-colored band showing today's weekday flyer, its dish name as real text, the price and
   "Pregunta también por el especial alternativo", plus a link to the specials page. The weekday is computed in
   `America/New_York` on the client. The static HTML (and the no-JS view) shows a neutral teaser with **no dish and no
   price**: "Cada día tiene su especial" plus a link to the specials page. The client swaps in today's flyer, dish
   and price.
4. **Our story (short):** the approved text (below) on one side, a photo on the other (interior or exterior once it
   arrives, see [06-photos.md](06-photos.md)), and a small detail line "Raíces en Caldas · Eje Cafetero" with a coffee
   leaf/bean line icon (the "C" touch).
5. **Reviews:** green band with the star glyphs, "4.4 en Google · más de 450 reseñas", a line "Lo que más destacan:
   el sabor casero y la atención cálida.", and buttons "Leer reseñas en Google" and "Dejar una reseña". **The
   "lo que más destacan" line is the owner's characterization; keep it only if the owner confirms that reviews say
   this (Q6), otherwise drop it.**
6. **Visit us:** address as H2, hours table (Mon–Thu, Fri–Sun, breakfast until 1 p.m.) and a happy hour card (cocktails $8; since 2026-11-17, see `../2026-11-17-hours-logo-design/`),
   **Cómo llegar** and **Llamar** buttons, a "Pide por teléfono" PhoneOrder block (first line "**Reservas:** llámanos al (718) 672-3456." / "**Reservations:** call (718) 672-3456.", then the phone number, delivery range line and the 3 apps as text links; see [menu-search design](../2026-11-15-menu-search-design/README.md) §5), and "¿Evento o grupo grande? Llámanos." Next to it is a click-to-load map (see below).
7. **Footer.**

### Approved story text

ES (approved by the owner):

> **Más de 30 años de sabor colombiano en Jackson Heights.**
> La Nueva Delicia lleva más de tres décadas sirviendo comida colombiana en el corazón de Queens. Nuestras raíces están
> en Caldas, en el Eje Cafetero, y se sienten en cada plato: recetas caseras, ingredientes frescos y todo preparado en
> su punto. Nuestro equipo atiende con cariño, porque lo que más nos importa es que cada persona que entra se sienta
> como en casa.

EN: a faithful translation, written by Claude and reviewed by the owner before launch:

> **30+ years of Colombian flavor in Jackson Heights.**
> La Nueva Delicia has served Colombian food in the heart of Queens for more than three decades. Our roots are in
> Caldas, in Colombia's coffee region, and you can taste them in every dish: home-style recipes, fresh ingredients,
> everything cooked just right. Our team serves with warmth, because what matters most to us is that everyone who
> walks in feels at home.

## Menu (approved mockup `menu-v1.html`)

Rules are in [04-menu.md](04-menu.md). Layout:

- H1 "Nuestro menú" with the price note below.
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

One section per weekday, Monday→Sunday. Today's day is highlighted and the page scrolls to it on load (client
side). Each day shows the flyer image (from `assets-inbox/especiales de la semana/`), the main special as HTML text,
the alternative special when one exists, and the price. The flyers have text baked in, so their `alt` must repeat
that text. Data is in [04-menu.md](04-menu.md). The owner chose to launch with these flyers as they are.

## Our story

The approved text, with a larger layout. Interior/exterior photos once they arrive. Then a short "what to expect"
row of three items (Claude's call, wording reviewed by the owner): Comida casera / Ingredientes frescos / Atención
cálida. CTA band at the end: Cómo llegar + Ver menú.

## Gallery

CSS columns (masonry, natural aspect ratio; see [dish-dialog design](../2026-11-22-dish-dialog-design/README.md)) of approved photos grouped by Comida, Bebidas, and El restaurante (the last only once photos exist). Tap
opens the larger image in a native `<dialog>`. No lightbox library. The images lazy-load.

## Visit us

The address, hours table (with the open-now badge), Cómo llegar, Llamar, a click-to-load map, the PhoneOrder block
("Pide por teléfono"; its first line is the reservations-by-phone copy "**Reservas:** llámanos al (718) 672-3456." / "**Reservations:** call (718) 672-3456.", then the delivery range line; see [menu-search design](../2026-11-15-menu-search-design/README.md) §5) with the 3 delivery app
buttons (secondary style, open in a new tab), the events line, and Instagram. Transit
info is left out until verified.

## Catering

`/es/catering/` and `/en/catering/`: title "Catering y pedidos grandes" / "Catering and large orders", an intro
(pickup at the restaurant only, no setup or service at the event), the lead time from
`restaurant.cateringLeadDays` (4 days) and a contact block (phone `tel:` link with `click_call`, email `mailto:`).
The contact block is always shown. The request form is added later and only when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is
set at build time. The events line on the Visit page stays plain text, followed by a separate link "Catering y pedidos grandes" /
"Catering and large orders" (`visit.cateringLink`) to this page. Privacy page: two paragraphs. The quote cart is saved
only in the browser and is sent to the restaurant only if attached to a catering inquiry. The catering form collects
name, phone, optional email, pickup date and time, approximate number of people, message and the attached quote; it
goes by email through Resend, Turnstile checks for bots, the site keeps no copy, and deletion requests go to
`restaurant.email` (rendered from data).

## Click-to-load map

To protect performance and privacy, no Google iframe loads by default. Show a static, styled card (green/cream, a
pin icon, the address) with a "Ver mapa" button. On click, swap in
`<iframe src="https://www.google.com/maps?q=<encoded name+address>&output=embed" loading="lazy">` (no API key). The
directions button never depends on the map.

## Open-now logic

The hours live in data. The client computes the status in `America/New_York` and shows one of: open (closes at X),
closing soon (60 min or less to close), or closed (opens at X, today or tomorrow). The server and static HTML render the plain
hours with no badge, to avoid a wrong cached status. Holidays are not modeled in the MVP (Q4).
