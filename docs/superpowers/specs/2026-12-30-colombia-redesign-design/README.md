# Colombia redesign: design

Approved by the owner 2026-12-30 (mockup, then plan). Replaces the visual direction of
[spec 05](../2026-11-12-website-design/05-design-system.md); everything else in the earlier specs stands.

| Page | What it covers |
|------|----------------|
| [design-system.md](design-system.md) | Tokens, type, shapes, components, motion |
| [pages.md](pages.md) | What each page looks like |
| [mockup.html](mockup.html) | The approved home mockup, source of the drawings (its photos are not committed) |

## Why

The owner: "the current site looks very flat, it gives me nothing". Visitors should feel they are visiting Colombia:
"joy, color, warmth, the hospitality of its people". The November direction (calm, editorial, no clichés) is reversed on
purpose by the owner.

## Idea

**A coffee town opens its window to you.** Painted shutters open on the bandeja paisa above a street of the Eje
Cafetero, where the restaurant has its roots (Caldas). The town comes back at night, windows lit, above the footer.

## Goals

- Color, warmth and hospitality on every page. All current functions, facts, URLs, events and SEO unchanged.
- Mobile stays fast (Lighthouse budgets in `lighthouserc.json` are not relaxed) and WCAG 2.2 AA.

## Anti-goals

- **Anything that reads as Mexican.** The owner rejected a first version for this: pointed triangular mountains,
  orange and pink sky, squat flat-color houses, zigzag bands. Use rounded green ridges with mist, the Nevado del Ruiz,
  wax palms, white two-storey houses with running wooden balconies, chambranas and a loaded Willys.
- Decoration that makes the menu harder to read. Stock photos. Invented facts.
- New copy, except the greeting: es "Sigue, estás en tu casa." / en "Come in, you're home."

## Approaches considered

1. **Illustrated coffee town with the opening window (picked).** Own SVG drawings, light, no photos needed that we lack.
2. Full-bleed photos or video of Colombia. Strong, but we have none of our own, stock would mislead, and it is heavy.
3. Only recolor the current layout. Cheap, but keeps the flat rhythm the owner dislikes.

## Constraints

- Static export; strict CSP (`img-src 'self' data:`, `font-src 'self'`). Script budget on `/es/`: 174080 bytes, so
  drawings are static SVG files and motion is CSS only. No new runtime dependency.
- Home photos stay ours. Light theme only.

## Release

Built on branch `colombia-redesign`. The owner checks the Cloudflare branch preview on a phone. **No merge to `main`
until the owner says yes.**
