# 05. Design system

The current source for direction, colour, type, shape, drawings and motion is the Colombia redesign
[design-system.md](../2026-12-30-colombia-redesign-design/design-system.md), with each page's look in
[pages.md](../2026-12-30-colombia-redesign-design/pages.md). Tokens are in `src/app/globals.css`. This page keeps only
what that redesign did not replace. It applies from branch `colombia-redesign`.

## History

The November 2026 direction (calm, editorial, restrained chrome, no illustration) was chosen by the owner and then
reversed by the owner on 2026-12-30: see the [redesign README](../2026-12-30-colombia-redesign-design/README.md). The
site is still light theme only (Claude's call; the photos are tuned for light surroundings).

## Layout

- Max content width 1152px (`max-w-6xl`); page gutter 16px on mobile and 32px from `md`. Colour bands, the hero and
  `PageHeader` are full-bleed.
- Breakpoints: Tailwind defaults. The bottom bar shows below `lg` (1024px); the desktop header (nav, phone,
  directions) switches at the same point.

## Components (inventory)

`Header` (in `HeaderShell`), `Chambrana`, `PageHeader`, `MobileNav`, `MobileActionBar`, `LanguageSwitch`, `Footer`,
`Button` (variants in design-system.md, min height 44px), `Eyebrow`, `OpenStatus` (client), `Hero`, `HeroWindow`,
`DishCard` (home favorite), `MenuCategorySection`, `MenuItemCard`, `MenuItemRow`, `CategoryChips` (client enhancement),
`MenuToolbar` (client: search box, swipe hint, chips), `PhoneOrder`, `TodaySpecial` (client part), `SpecialDayCard`,
`StoryTeaser`, `ReviewsBand`, `VisitBlock`, `HoursTable`, `MapEmbed` (click-to-load, client), `DeliveryLinks`,
`GalleryGrid` and `GalleryDialog` (client), `PhotoPlaceholder` (dev only, see [06-photos.md](06-photos.md)). The gallery
dialog and the mobile nav panel use the native `<dialog>` element (no Radix), to stay inside the JS budget. Use
shadcn/ui only for primitives that ship no client JS, or skip it. Lucide for icons.

## Accessibility

- WCAG 2.2 AA: visible focus rings (colour chosen per background, 3:1), targets at least 44px, focus not obscured by
  sticky bars (2.4.11), skip link, `lang` attribute per locale, semantic landmarks, one H1 per page, alt text on every
  image, and the menu works without JS.
- Contrast rules for the palette: design-system.md.
- `prefers-reduced-motion` is respected.

## Voice

Warm and plain, like a family host. Spanish uses "tú". Short sentences. Avoid superlatives ("el mejor de NY").
English is the same voice, not a literal translation.
