# Tasks 4 to 7: pages

## Task 4: home

Files: `src/components/home/*`, `src/components/shared/{DishCard,HoursTable,PhoneOrder,DeliveryLinks,MapEmbedLive,OpenStatusLive}.tsx`,
`src/app/globals.css` (window, reveal), `messages/*.json` (`home.hero.greeting`), `tests/e2e/home.spec.ts`.

- `HeroWindow` (new, server): white frame with a blue outline, the bandeja photo (`priority`, right `sizes`: about 33vw from
  `md`, 70vw below), two `aria-hidden` shutters, `flowers.svg`. Shutter end state `scaleX(-.4) skewY(±9deg)`, keyframes from
  `none`, as in the mockup. Without animation support or with reduced motion they are simply open.
- Hero: mockup layout and sky; `town.svg` at the bottom, `width: max(100%, 1000px)`, centered. Bottom padding keeps all
  text above the second ridge at 320, 390, 768, 1366 and 1900px. Below `lg` no hero buttons (the bottom bar has them).
- `OpenStatus` sits on a light sky here: the open dot needs 3:1 against it, so give the component a `tone` prop
  (`"dark"` default, `"light"` uses `leaf-700`). `/visit/` also uses the light tone.
- Favorites, Today, Story, Reviews, Visit: pages.md and the mockup. Keep the whole-card link, the dialog, the scroll list
  with its label and focus, and the stars' accessible name in Reviews (the big number replaces the visible stars;
  `role="img"` with the label moves to it).
- `DishCard` name: display 800 at 1.25rem (below the fold, so the font swap does not shift the first screen; check CLS).
  Buttons on the blue band get the `cream-50` ring. Replace the pills and radii left in `MapEmbedLive` and `HoursTable` (the
  happy hour price tag stays a pill).
- Reveal on scroll: one utility `rise-in` in `globals.css` as design-system.md says.
- Tests: greeting in both languages; at 390 and 1366px the photo is visible, there is no horizontal scroll at 320px, and
  with reduced motion the shutters do not cover the photo's center (`elementFromPoint`).

- From the Task 3 review, in a separate first commit:
  - Below `lg` a cream band shows between the night footer and the bottom bar (body padding is taller than the bar). Paint
    it `night-950`, for example with a footer `box-shadow` downwards; keep the body padding and add no scroll height.
  - `tests/e2e/menu.spec.ts:125`: after `page.goto("/en/menu/#cocteles")` wait for the search box to be visible (hydration)
    before the existing 500 ms. No assertion changes.
  - `tests/e2e/chrome.spec.ts`, strip test: really scroll to 600 and expect the strip out of view and the header at top 0.
  - `globals.css` comment on the mango limit: add `leaf-700`.

- From the Task 4 review and the main session's look (2026-12-30):
  - Favorites focus ring drawn above the cards (wrapper overlay, white inside green); status dot in the light tone gets a
    `ring-2 ring-cream-50` halo; English H1 on phones 2.25rem so the font swap does not change its line count.
  - Reviews: the big number is part of the H2, so "4.4 en Google · 450+ reseñas" reads once. Same message, no new copy.
  - Map card before loading: sky and `hills.svg` instead of a flat green block, green text, terra button. Styles in
    `globals.css`, not in the client component.
- Preloading `town.svg` is accepted: it is the LCP element (1.6 s against 2.3 s without).

**Script budget, Tasks 5 and 6:** `/es/` has about 300 bytes left of 174080. Measure it in each task; put new styling in
`globals.css` or server components. The budget is not raised.

## Task 5: menu, dish dialog, quote

Files: `src/app/[locale]/menu/page.tsx`, `src/components/menu/*`, `src/components/dish/*`, `src/components/quote/*`.

- `PageHeader` holds the H1, price note and PDF link. `MenuCategorySection` gets `colorIndex`; heading, rule and card edge
  use `--c` and `--t`. Rows stay plain. Sticky offsets untouched; the toolbar tests must pass as they are.
- `PageHeader` children stay left-aligned and at most `max-w-2xl` wide: from 1100px up the tall palms fill the right 15%.
  Check the PDF link's contrast and focus ring on the sky. The search box and its placeholder change shape together.
- From the Task 4 re-review: `.map-card` in `globals.css` cuts the hills off between 672 and 767px wide. Use background size
  `max(100%, 640px) auto`, update its comment, and add 760px to the widths in the map card test.
- Replace the pills left in `QuotePanel`, `QuoteAddHost`, `CategoryChips`, `MenuToolbar` and the `DishDialog` close button.
- Dialogs and panel: tokens and shapes only.
- `scripts/import-photos.ts` hard-codes the old green for the generated icons: update it to `#17452F` and regenerate only the
  icons (favicon, `icon.png`, `apple-icon.png`); photos must not change.

**Task 5 review decisions (2026-12-30):**

- `PageHeader` on phones: bottom padding `max(88px,11vw)` and hills strip `max(88px,15vw)`, so the menu header is within
  230px plus wrapped text. Every page with `PageHeader` inherits it.
- The "no results" message must clear the toolbar when an unmatched term is set in one step (paste) after scrolling. The
  taller header exposed it, so it is fixed in this task.
- Not in this redesign (same on `main`, a behavior change): below `lg`, tapping a chip and then swiping the chip row for
  the first time highlights the previous category. Suggested later fix: `CategoryChips.tsx:77`, `stackBottom + 36`, with
  an e2e test.
- The `hills.svg` preload stays (LCP 1.7 s against 2.7 s without).

## Task 6: other pages

Files: `src/app/[locale]/{specials,our-story,visit,catering,privacy}/page.tsx`, `src/app/not-found.tsx`,
`src/components/specials/*`, `src/components/catering/*`.

- As pages.md. Today's special card: mango background, all its text green or charcoal (no terra). Form fields: white,
  `rounded-control`, error text still 4.5:1. The 404 has no layout: it renders `PageHeader` without the site header.

- The 404 also gets the chambrana strip above its `PageHeader`.
- `/visit/` shifts when the open status and special hours appear (CLS 0.11 at 390px, 0.14 at 320px, older than this
  work): reserve space so it stays under 0.05. Adjoining `relative` cards hide a parent's focus ring; check it.
- Replace the pills left in `not-found.tsx` and the `CateringForm` submit button, and the old uppercase 404 label.

**Task 6 review decisions (2026-12-30):**

- `/visit/`: the special hours notice goes between the hours table and the happy hour card, next to the hours it corrects.
  CLS stays under 0.05.
- Story: one landscape, not two. `PageHeader` gets `art="town"`: the title sits on the sky of the town drawing, above the
  Nevado. No hills strip, no second chambrana, no `.town-band`.
- Specials flyers: phone `sizes` is `calc(60vw - 57px)`. The rest of that page's LCP is backlog (today's card is only
  known after hydration).
- Backlog, same on `main`, owner to decide: on a closed day the special is still marked "Hoy"; after a catering request
  is sent on a phone, the confirmation is above the visible area; the menu search only matches the page's language.

## Task 7: release gate (main session)

- `npm run ci`, `CHROME_PATH=/usr/bin/google-chrome npx lhci autorun`, then `npm run check:ga` alone. Budgets not relaxed;
  if mobile LCP or bytes fail, simplify the drawings first.
- Screenshots of every page in both languages at 390 and 1366px, checked by the main session.
- Docs: spec 05 points here, spec 03 (sections), 07 (fonts, art), README, `docs/handoff.md`, project CLAUDE.md (art script,
  tokens).
- Final branch review by reviewer-opus with fresh context. Push the branch; send the owner the preview link.
  **Merge only after the owner's yes.**
