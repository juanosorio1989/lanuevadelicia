# 02. Business facts

Only these facts may appear on the site. Anything else needs owner confirmation first. Store them in one data file
(`src/data/restaurant.ts`, see [07-technical.md](07-technical.md)) so NAP stays identical everywhere.

| Fact | Value | Source |
|------|-------|--------|
| Name | La Nueva Delicia (no "s") | Owner; logo |
| Address | 93-16B 37th Ave, Jackson Heights, NY 11372 | Google Maps listing (owner's link). Printed menu says "9316 37 Ave"; Grubhub says "9316 37th Ave Suite B". Use the Google form everywhere. |
| Phone | +1 718-672-3456 (display: (718) 672-3456). The main restaurant line, also used for delivery, and the number on Google | Owner, 2026-11-12 |
| Hours | Mon–Thu 9:00 a.m.–9:00 p.m.; Fri–Sun 9:00 a.m.–10:00 p.m. | Owner, 2026-11-12 |
| Breakfast | Served until 1:00 p.m. | Printed menu |
| Happy hour | Mon–Fri 12:00–7:00 p.m.; Sat–Sun 5:00–8:00 p.m.; all cocktails $8 | Printed drinks menu |
| Phone orders | Pickup and delivery by phone | Owner, 2026-11-15 ([menu-search design](../2026-11-15-menu-search-design/README.md)) |
| Delivery range | Up to 1 mile free; 1–1.5 miles extra charge (amount not shown); beyond 1.5 miles only via the apps | Owner, 2026-11-15 ([menu-search design](../2026-11-15-menu-search-design/README.md)) |
| Reservations | By phone, no minimum party size | Owner, 2026-11-15 ([menu-search design](../2026-11-15-menu-search-design/README.md)) |
| Holidays | Regular hours; closed every January 1. One-off: closes at 5:00 p.m. on 2026-12-31 (opens 9:00 a.m.), closed 2027-01-01 (`restaurant.specialHours`); happy hour on 2026-12-31 is 12:00–4:00 p.m. (start assumed, as on any Thursday); a temporary notice with the hours table (above it; on `/visit/` between the table and the happy hour card) and above the footer hours (every page) lists those dates from 7 days before until they pass | Owner, 2026-11-15 ([menu-search design](../2026-11-15-menu-search-design/README.md)) and 2026-12-30 ([New Year plan](../../plans/2026-12-30-new-year-hours/README.md)) |
| Sales tax | 8.875% of the items subtotal, rounded up to the cent (`pricing.salesTaxPer100k` 8875) | Owner + receipt 2026-12-13 ([quote cart](../2026-12-15-quote-cart-design/cart.md)) |
| Card surcharge | 4% of the cash total, credit and debit, rounded up to the cent; Zelle pays the cash price; no tips (`pricing.cardSurchargePer100k` 4000) | Owner + receipt 2026-12-13 ([quote cart](../2026-12-15-quote-cart-design/cart.md)) |
| To-go fee | $0.50 per unit of every item (`pricing.toGoFeeCents` 50). Shown as a note only; never added to quote totals | Owner + receipt 2026-12-13; note-only decision 2026-12-15 |
| Catering lead time | Pickup at least 4 days after the inquiry (`cateringLeadDays`) | Owner, 2026-12-15 ([quote cart](../2026-12-15-quote-cart-design/README.md)) |
| Instagram | @lanuevadeliciarestaurante → https://www.instagram.com/lanuevadeliciarestaurante/ | Owner. (The printed menu shows an old handle with a trailing underscore; do not use it.) |
| Google Maps | https://maps.app.goo.gl/4CmW2ZLtRpvPJKb56 | Owner |
| Google rating | 4.4 ★, 452 reviews (as of 2026-11-12) | Owner |
| Uber Eats | https://www.ubereats.com/store/la-nueva-delicias/uPk0HRZTWfGVY-h8iVvtoA | Owner |
| DoorDash | https://www.doordash.com/store/la-nueva-delicia-jackson-heights-704445/13145759 | Owner |
| Grubhub | https://www.grubhub.com/restaurant/la-nueva-delicia-9316-37th-ave-suite-b-jackson-heights/3157876 | Owner |
| Domain | lanuevadelicia.com (registered at Hostinger; DNS on Cloudflare since 2026-11-17) | DNS lookup 2026-11-11; cutover 2026-11-17 |
| Email | info@lanuevadelicia.com (Hostinger Mail); used on the privacy page only | Owner |
| Age | "más de 30 años" / "30+ years" in Jackson Heights | Owner approved the claim |
| Roots | Caldas, Eje Cafetero (Colombia's coffee region) | Owner |

## Rules for using facts

- **Rating:** show it as text ("4.4 ★ · más de 450 reseñas en Google") with a link to the Google listing. Rounding
  the count down to "450+" is Claude's call, so the text stays true as reviews grow. Keep the exact numbers and
  `asOf` date in data. Never put `aggregateRating` in structured data (see [08-seo-analytics.md](08-seo-analytics.md)).
- **Directions link:** `https://www.google.com/maps/dir/?api=1&destination=` + URL-encoded
  `La Nueva Delicia, 93-16B 37th Ave, Jackson Heights, NY 11372`. Add `&destination_place_id=<ChIJ…>` once the Place
  ID is known (Q2).
- **Phone link:** `tel:+17186723456`.
- **Prices:** restaurant prices from the printed menu only, never app prices. Show the note "Precios en el
  restaurante; en las apps de domicilio pueden variar." / "In-restaurant prices; delivery app prices may differ."
- **Transit directions:** do not publish until verified by the owner (Q5).
