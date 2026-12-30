# Pages

**All pages.** Green header; the chambrana strip (22px high) sits just below it, not sticky, so sticky offsets do not
change. "Directions" in the header is `accent`. The current nav item has a mango underline. The footer is `night-950`
with `town-night.svg` standing on its top edge; below `lg`
its color also fills the body padding behind the bottom bar (a shadow, no extra scroll height).

**Interior page header** (`PageHeader`): sky gradient (#A9DCEE to #FFF0BD), H1, lead, `hills.svg` at the bottom. Compact on
phones (at most 230px high plus wrapped text, with an 88px strip of hills) so content starts soon. Used by menu, specials, story, visit, catering,
privacy and the 404. It preloads `hills.svg`: on phones it is the largest paint (on `/menu/` LCP 1.7 s against 2.6 s
without). The story page takes the town drawing instead (below). The 404 preloads nothing: the root not-found is part of
every page's tree, so its preload would reach all of them.

**Home**, in order (same as today):
1. Hero: greeting, H1, lead, buttons (from `lg`), open status and rating; the window with shutters, photo and flowers;
   `town.svg` across the bottom. Phone: text, then window, then town. The Willys is fully visible at 390px.
   The English H1 is half again as long: 2.25rem below `md` (the late display font then keeps its line count) and
   capped at 4rem from `md`. The town is often the largest paint, so
   `Hero` preloads it. The open-status dot uses the light tone (also on `/visit/`): leaf when open, terra when closing
   soon, with a cream halo because the dot can sit on the far ridge.
2. Favorites: four house fronts under one tiled roof: framed photo, name, line, then a painted plinth with price and the
   quote control. Phone: horizontal scroll, one card and a bit visible.
3. Today: full-width mango band, flyer in a white frame tilted -3 degrees, price large in green.
4. Story: green band, mango title, coffee branch behind, storefront photo in a white and mango frame, uncropped.
5. Reviews: blue band, the rating very large in mango as the start of the heading, buttons `accent` and `light`.
6. Visit: hours, happy hour panel, buttons, phone order; map card beside it. Before loading, the map card is sky with `hills.svg` along the bottom,
   green text and a terra button, on home and `/visit/`.

**Menu.** The page header holds the H1, the price note (as its lead) and the PDF link, which turns charcoal on hover
(terra is under 4.5:1 on the sky). Each category takes a section color: heading in the color, a 6px two-tone rule under
it (4px main, 2px trim), photo cards with a 6px bottom edge in the same two colors. A focused card draws its ring white
inside green, clear of the edge. Text rows, category notes and subcategory headings stay as they were. Search box,
chips, sticky behavior and offsets unchanged; only their corners (`rounded-control`).

**Specials.** Framed flyers, each in its weekday's section color; today's card in mango with its badge, its text only
green or charcoal.

**Story.** The header carries the town landscape instead of the hills (`PageHeader art="town"`): eyebrow and title on
its sky, above the Nevado's snow, with the sun whole on wide screens. Then the text and photo, then the three "what to
expect" cards as house fronts, then the green call to action.

**Visit, catering, privacy, 404.** `PageHeader` and the new tokens; same content and form. On `/visit/` the address and
open status sit in the header (the status line is reserved), and the temporary special-hours notice goes between the
hours table and the happy hour card, next to the hours it corrects: it appears only after mount, layout shift stays
under 0.05, and there is no gap on the days it is absent. The 404 has no site header; its chambrana strip sits above the
`PageHeader`.

**Quote panel, choice picker, dish dialog.** New tokens and shapes, same layout. The quote control has a white background
so it reads on colored plinths, and the stepper keeps the exact size of the button.

**Gallery** (hidden): inherits tokens only.
