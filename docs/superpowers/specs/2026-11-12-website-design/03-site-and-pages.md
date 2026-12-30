# 03. Site and pages

Sitemap, global elements and the home page. The other pages are in [03b-inner-pages.md](03b-inner-pages.md). The look
(colours, drawings, shapes) is in the [Colombia redesign pages](../2026-12-30-colombia-redesign-design/pages.md).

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
404 page (real 404 status) links to Menu and Visit in both languages. It has no site header: the chambrana strip sits
above its page header.

Nav labels (ES / EN): Inicio / Home (added 2026-11-17) · Menú / Menu · Especiales / Specials · Nuestra historia / Our story ·
Visítanos / Visit us · Catering / Catering (added 2026-12-15; in the desktop header only from 1280px, because 1024px has no room; the mobile nav and the footer always list it). (Galería / Gallery is hidden from navigation and sitemap since 2026-11-15, page kept; see
[menu-search design](../2026-11-15-menu-search-design/README.md).)

## Global elements

- **Header (desktop, 1024px and up):** dark green bar. Logo (left) → nav (current page has a mango underline) → language switch `ES | EN` (current locale bold) → quote button (bag icon, count badge; the text label shows from 1280px, below that the label is only the accessible name) → phone
  number as a `tel:` link → mango button "Cómo llegar". It sticks to the top on scroll and shrinks a little.
- **Chambrana strip:** a decorative balcony rail, 22px high, just below the header on every page and inside the mobile
  nav panel. It is not sticky.
- **Header (mobile and tablet, below 1024px):** logo, language switch, and a menu button that opens a full-screen nav panel. No phone or
  directions in the header, because the bottom bar has them.
- **Mobile bottom bar (below 1024px, every page):** fixed, 4 cells: Menú (link to menu) · **Cómo llegar**
  (terracotta, slightly wider, the primary action) · Llamar (`tel:`) · Cotización (opens the quote panel). Icon above the label. Leave bottom padding so it
  never covers content; respect `env(safe-area-inset-bottom)`.
- **Quote panel:** a native modal `<dialog>` mounted once in the locale layout (right drawer at lg+, full screen below),
  opened from the header/bottom-bar quote button; its code loads on first open. See the
  [quote cart spec](../2026-12-15-quote-cart-design/cart.md).
- **Language switch:** links to the same page in the other locale (not to home).
- **Interior page header** (every page below except the gallery): a sky gradient with the H1, an optional eyebrow and
  lead, and a drawing along the bottom (the hills; the town on Our story).
- **Footer:** the town at night stands on a dark footer with name, address, phone, hours, Instagram, the 3 delivery
  apps, site links, privacy link, © year.

## Home

In order:

1. **Hero:** sky gradient over the town drawing. Greeting "Sigue, estás en tu casa." / "Come in, you're home.", H1
   "El sabor de Colombia, cerca de ti.", supporting copy "Comida casera, fresca y en su punto, con más de 30 años en
   Jackson Heights. Ven a sentirte como en casa.", buttons **Cómo llegar** (primary) and **Ver menú** (white), then the
   open-now badge ("Abierto ahora · cierra a las 9:00 p.m." / "Cerrado · abre mañana a las 9:00 a.m.") and "★ 4.4 en
   Google (450+ reseñas)". Beside it, a window with painted shutters that open once, the bandeja paisa photo and a
   flower box. On phones: text, then window, then town. Below 1024px the buttons are hidden (the bottom bar covers
   them); the status and rating stay.
2. **Favorites of the house:** eyebrow "Los favoritos de la casa", H2 "Platos que nos piden una y otra vez", the button
   "Ver el menú completo →" beside them, and 4 house-front cards with photo, name, short line, price and quote control:
   Bandeja Paisa ($23), Calentado con chuleta ($12.99, "Desayuno hasta la 1 p.m."), Arroz a la marinera ($28), Picada
   doble ($65, "Para compartir"). The list is driven by the `featured` flag in menu data. Horizontal scroll on phones,
   two by two from `md`, four across from 1100px. Tapping a card opens the dish dialog (2026-11-22-dish-dialog-design).
3. **Today's special:** mango band with today's weekday flyer in a tilted white frame, its dish name as real text, the
   price and "Pregunta también por el especial alternativo", plus a button to the specials page. The weekday is computed
   in `America/New_York` on the client. The static HTML (and the no-JS view) shows a neutral teaser with **no dish and
   no price**: "Cada día tiene su especial" plus the button. The client swaps in today's flyer, dish and price. On a day
   the restaurant is closed (a `specialHours` entry without hours, or a yearly `closedDates` date with no entry, as in
   the open-now logic) the neutral teaser stays. An open tab follows New York midnight both ways.
4. **Our story (short):** green band with the approved text (below), "Raíces en Caldas · Eje Cafetero" with a leaf icon,
   a coffee branch behind, and the storefront photo, uncropped, in a white and mango frame.
5. **Reviews:** blue band; one heading with the rating very large and "en Google · 450+ reseñas", and the buttons "Leer
   reseñas en Google" and "Dejar una reseña". A "lo que más destacan" line is not shown: it waits for the owner to
   confirm that reviews say it (Q6).
6. **Visit us:** address as H2, hours table (Mon–Thu, Fri–Sun, breakfast until 1 p.m.) and a happy hour card (cocktails
   $8; since 2026-11-17, see `../2026-11-17-hours-logo-design/`), **Cómo llegar** and **Llamar** buttons, a "Pide por
   teléfono" PhoneOrder block (first line "**Reservas:** llámanos al (718) 672-3456." / "**Reservations:** call (718)
   672-3456.", then the phone number, delivery range line and the 3 apps as text links; see
   [menu-search design](../2026-11-15-menu-search-design/README.md) §5), and "¿Evento o grupo grande? Llámanos." Next to
   it is the click-to-load map ([03b](03b-inner-pages.md#click-to-load-map)).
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
