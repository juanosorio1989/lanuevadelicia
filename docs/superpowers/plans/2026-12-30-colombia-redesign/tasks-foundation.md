# Tasks 1 to 3: foundation

## Task 1: tokens, fonts, buttons, palette

Files: `src/app/globals.css`, `src/lib/fonts.ts`, `src/lib/palette.ts` (new), `src/components/ui/{Button,Eyebrow}.tsx`,
`src/components/quote/quote-control-classes.ts`, `tests/unit/{tokens,button}.test.*`, new `tests/unit/palette.test.ts`.

- `globals.css`: token values and new tokens from design-system.md, `--font-display: var(--font-bricolage), system-ui,
  sans-serif`, `--text-hero|page|section` with their line heights, `--radius-control: 12px`, `--radius-card: 0px`,
  `--radius-band: 0px`. Base layer: h1 to h3 weight 800, letter-spacing -0.025em, balance.
- `fonts.ts`: `Bricolage_Grotesque` (weights 600, 800), exported as `bricolage`, in `fontVariables`; remove Playfair.
- `Button`: `rounded-control`, hover lift `motion-safe:hover:-translate-y-0.5`, variants `accent` and `light` (focus
  outline: charcoal for `accent`, green for `light`; both get `cream-50` through `className` when on dark, as today).
- `palette.ts`: `export const SECTION_COLORS: readonly { main: string; trim: string }[]` (the four pairs, as
  `var(--color-…)`) and `sectionColor(index: number)` that cycles. Components set `--c` and `--t` with `style`.
- `quote-control-classes.ts`: add button `bg-white`, both `rounded-control`, stepper with `ring-2 ring-white`; sizes
  unchanged (44px, 8.25rem).
- Tests first: the token test lists the new values and checks every pair named in design-system.md at 4.5, and mango on
  blue at 3; palette cycles; Button test covers the two new variants.

- Added 2026-12-30: `MenuItemCard` dish name uses `font-sans` (design-system.md, Type), or the font swap shifts the menu.

## Task 2: drawings

Files: `scripts/build-art.mjs` (new), `public/art/*.svg` (new), `public/_headers`, `package.json` script `art`,
`scripts/check-out.mjs`, `tests/unit/art.test.ts` (new), README command table.

- Port the drawing functions from the spec's `mockup.html` (`house`, `town`, `palm`, `jeep`, the landscape, night town,
  flowers, coffee, chambrana tile) to a Node script with no dependency that writes the six files in design-system.md.
  Same shapes, colors and positions as the mockup. `hills.svg` is new: the two nearer ridges, coffee rows and palms of the
  landscape, no houses or street, transparent above the ridges.
- Round coordinates to 1 decimal. Reuse houses' repeated parts with `<use>` where it saves size. Unique ids per file.
  An SVG used as an image cannot load fonts: draw WILLYS as stroked paths, not `<text>`.
- Leave out the sun animation. No `<script>`, no external reference.
- `_headers`: `/art/*` with `Cache-Control: public, max-age=86400`. `check-out.mjs`: require the six files.
- Test: running the generator reproduces the committed files byte for byte; each file parses, has a viewBox, contains no
  `<text`, `<script` or `http` other than the xmlns; gzip sizes: `town.svg` at most 22 KB, each other at most 12 KB.

## Task 3: chrome

Files: `src/components/layout/*`, `src/app/[locale]/layout.tsx`, `src/components/layout/PageHeader.tsx` (new),
`src/components/layout/Chambrana.tsx` (new), related e2e tests.

- `Chambrana`: an `aria-hidden` div, 22px high, `chambrana.svg` repeated on x. Rendered in the layout right after
  `Header`, outside the sticky element, so `--menu-header-h` stays correct.
- Header: tokens; directions button `accent`; active link with a 3px mango underline and bold.
- `PageHeader({ title, lead?, children? })`, server component: spec pages.md. Decoration is a CSS background, `aria-hidden`.
  Text never overlaps the darker ridges (`green-900` on them is 3.25). Not used by pages until Tasks 5 and 6.
- Footer: `bg-night-950`; above the columns a block `aspect-[1600/330]`, `min-h-[190px]`, with `town-night.svg` centered
  at the bottom over the page background. Labels in mango. `SpecialHoursLive` dark tone still readable.
- Keep `focus-visible:outline-cream-50` on the `accent` header button (charcoal on green is 1.45:1). Replace the pills left in
  `NavLinks`, `MobileNav` and `SkipLink` with `rounded-control`.
- Mobile nav: green with a chambrana strip under the close row; mobile bar: same layout, new tokens.
- From the Task 2 review:
  - `hills.svg` only (`hills()` in `scripts/build-art.mjs`, then `npm run art`; `town.svg` must not change): every palm
    trunk runs past the bottom edge (y=240) with its crown where it is; the palm at x=104 uses a taller factor (about 1.0)
    so its crown clears the near ridge; the far ridge has a slight corner at x=720, so use control point (900, 315) in
    place of (900, 290). In the spec and the comment say "no crown is cut at the top".
  - `PageHeader` on phones: `background-position: right bottom`, so the tall palm group shows. Reserve space for the strip.
  - `Chambrana`: `background-size: auto 22px`; check for hairline seams at 1x and 2x.
  - Footer: overlap `town-night.svg` 1px onto the footer, as in the mockup, to avoid a hairline.
