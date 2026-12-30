# 07. Technical design

## Stack (from the brief, adapted for static hosting)

Next.js (App Router, latest stable), React, TypeScript (strict), Tailwind CSS, shadcn/ui (only where it helps),
Lucide icons, next-intl, Zod. No database. One form (catering, without React Hook Form) posting to one Cloudflare Pages
Function (see "Hosting and deploy"); there is no other backend.

## Static export (owner decision: Cloudflare Pages now, AWS later)

- `output: 'export'`, `trailingSlash: true`. `next build` writes `out/`, which is plain static files that work
  unchanged on Cloudflare Pages and later on S3 + CloudFront.
- No middleware, no server actions, no route handlers that need a runtime, no ISR. Anything dynamic (open-now,
  today's special, active menu chip, map load, gallery dialog) is a small client component.
- **Images:** `next/image` default optimization is not available in export. Use `next-image-export-optimizer`
  (generates WebP variants at build) through a single `<Img>` wrapper component, so the optimizer can be swapped
  later. Claude's call; an equivalent sharp-based prebuild script is acceptable if the library blocks the build.
  The only image with `priority` is the home hero photo (drawings are preloaded, see below).
- **i18n with next-intl in export mode:** `app/[locale]/…` with `generateStaticParams` for `es` and `en`, and
  `setRequestLocale` in every layout and page. Messages live in `messages/es.json` and `messages/en.json` (UI strings
  only). Content with two languages (menu, facts, specials) keeps `es` and `en` fields side by side in the TypeScript
  data files.
- **Root layout pattern (next-intl):** `app/layout.tsx` only passes `children` through (no `<html>`).
  `app/[locale]/layout.tsx` renders `<html lang={locale}>`. There is **no** `app/page.tsx`.
- **Root rewrite:** `public/_redirects` contains `/ /es/ 200` (Cloudflare rewrite, no redirect hop; see [root-rewrite design](../2026-11-17-root-rewrite-design/README.md)). `public/index.html` (copied to
  `out/index.html` because no `app/page.tsx` exists) is a fallback for hosts without rewrite rules:
  `<meta http-equiv="refresh" content="0; url=/es/">` plus `<link rel="canonical" href="https://lanuevadelicia.com/es/">`.
  On AWS later, a CloudFront Function rewrites the request URI `/` to `/es/index.html` (not a redirect).
- **404:** `app/not-found.tsx` renders its own `<html lang="es">` and is a single **bilingual** 404 page (Spanish
  first, English below) with links to `/es/menu/`, `/es/visit/`, `/en/menu/` and `/en/visit/` (Claude's call). This
  makes Next write `out/404.html`, which Cloudflare Pages serves with status 404. Without it, Pages falls back to SPA
  mode and every bad URL returns 200 (a soft 404). On AWS, a CloudFront custom error response points at `/404.html`.
  `app/[locale]/not-found.tsx` is optional (it only renders on an explicit `notFound()`).
- **`sitemap.ts` / `robots.ts`:** `export const dynamic = 'force-static'`.
- **Headers (`public/_headers`):**
  - `/_next/static/*` → `Cache-Control: public, max-age=31536000, immutable` (content-hashed).
  - Images (`/images/*` and the optimizer output folder `/nextImageExportOptimizer/*`) →
    `public, max-age=86400`, because file names carry no hash and a replaced photo must show up within a day. The same
    for `/art/*` (and the menu PDF).
  - Security: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and a CSP that
    is necessarily permissive for scripts. A static export inlines the RSC payload scripts and nonces need a server,
    so: `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://challenges.cloudflare.com`;
    `connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com`;
    `img-src 'self' data: https://*.google-analytics.com https://www.googletagmanager.com`;
    `frame-src https://www.google.com https://maps.google.com https://challenges.cloudflare.com` (Turnstile); `style-src 'self' 'unsafe-inline'`;
    `font-src 'self'`; `default-src 'self'`. Verify there are no CSP console errors on the preview.

## Fonts and drawings (Colombia redesign)

- **Fonts** (`src/lib/fonts.ts`, `next/font/google`, self-hosted at build, latin only, `display: swap`): Bricolage
  Grotesque 600 and 800 for display, `preload: false` (a preload competed with the hero image); DM Sans 400, 500 and 700
  for body text, preloaded.
- **Drawings:** six static SVG files in `public/art/`, written by `scripts/build-art.mjs` (`npm run art`) and committed;
  never edit them by hand (`tests/unit/art.test.ts` compares them with the script). Used as CSS backgrounds, decorative.
  `check:out` requires them in `out/art/`.
- **Preloads** (`react-dom` `preload`, high priority), because CSS backgrounds are discovered late and the drawing is
  often the largest paint: `town.svg` on home and Our story; `hills.svg` on menu, specials, visit, catering and privacy
  (`PageHeader`). The 404 preloads nothing: the root not-found is part of every page's tree, so its preload would reach
  all of them.

## Project structure

```
src/
  app/[locale]/{page.tsx, menu/, specials/, our-story/, gallery/, visit/, privacy/, layout.tsx, not-found.tsx}
  app/{sitemap.ts, robots.ts}          # static output
  components/{layout,home,menu,specials,gallery,visit,ui}/
  data/{restaurant.ts, menu.ts, specials.ts, photos.ts}
  i18n/{routing.ts, request.ts}
  lib/{hours.ts, links.ts, seo.ts, analytics.ts, fonts.ts, palette.ts}
  types/{restaurant.ts, menu.ts}
messages/{es.json, en.json}
public/{images/…, art/, _redirects, _headers, favicon…}
scripts/{import-photos.ts, build-art.mjs}
```

## Data models (shape; the builder finalizes them)

```ts
type Locale = 'es' | 'en';
type L10n = { es: string; en: string };

interface MenuItem {
  id: string;               // kebab-case, stable
  category: CategoryId;
  subcategory?: L10n;       // e.g. { es: 'Jugos naturales', en: 'Fresh juices' }
  name: L10n;
  description?: L10n;
  price?: number;           // USD; omit when only options carry prices
  options?: { label: L10n; price?: number }[]; // flavors (no price), "en leche/en agua" (own price)
  image?: PhotoId;
  featured?: boolean;
  available?: boolean;      // default true
  allergens?: string[];     // unused in MVP
}
interface MenuCategory { id: CategoryId; name: L10n; note?: L10n; order: number; }
// Weekdays use ISO numbering everywhere: 1 = Monday … 7 = Sunday (NOT JS getDay(), where Sunday = 0).
type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
interface SpecialDay { day: IsoWeekday; main: L10n; alternative?: L10n; price: number; flyer: PhotoId; }
interface HoursRule { days: IsoWeekday[]; open: string; close: string } // 'HH:MM', 24h, America/New_York
type Hours = HoursRule[];  // MVP: [{days:[1,2,3,4],open:'09:00',close:'21:00'},{days:[5,6,7],open:'09:00',close:'22:00'}]
```

`restaurant.ts` holds every fact from [02-business-facts.md](02-business-facts.md). All data files are validated with
Zod schemas at build (a failed validation fails the build), so a bad price or a missing translation never ships.

## Environment

`NEXT_PUBLIC_GA_ID` (GA4 measurement id; if unset, analytics is not loaded), `NEXT_PUBLIC_SITE_URL`
(`https://lanuevadelicia.com`) and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (public Turnstile site key; if unset, the catering
form is not rendered). Commit `.env.example`; real values go in Cloudflare Pages settings. No secrets exist
in this project, except the catering Pages Function secrets below (2026-12-15).

## Hosting and deploy

- GitHub repo → Cloudflare Pages Git integration. Build command `npm run build`, output `out`, Node LTS. Preview
  deployments for branches.
- Domain: DNS is at Hostinger today. Cloudflare Pages accepts an **apex** custom domain only when the zone is on
  Cloudflare, so the plan is: **move the nameservers to Cloudflare** (the registration can stay at Hostinger).
  Before the switch, copy every existing DNS record (MX, email SPF/DKIM, verification TXT, other subdomains) into the
  Cloudflare zone, so nothing breaks (see Q10). Then add `lanuevadelicia.com` and `www.lanuevadelicia.com` as custom
  domains on the Pages project. **www → apex** is a Cloudflare Redirect Rule on the zone (301), because `_redirects`
  cannot match on hostname. Every step is an owner-approved manual step at launch: no account, cloud resource or DNS
  change without asking. The Hostinger WordPress "Coming Soon" site is retired after the cutover.
  **Done 2026-11-17** (owner-approved): apex is the Pages custom domain; www is not added to Pages, the Redirect Rule
  catches it first (`http*://www.lanuevadelicia.com/*`, so plain-http www also redirects). Mail records must stay
  DNS only (see `docs/handoff.md`).
- Pages Function (2026-12-15): `functions/api/catering.ts` (`POST /api/catering`, other methods 405) ships with the
  site through the Git integration. It sends catering inquiries by email (spec
  `2026-12-15-quote-cart-design/catering-form.md`). Secrets, set only in the Pages settings (production and
  preview), never in the repo: `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`. The logic lives in
  `src/lib/catering-handler.ts` (tested with Vitest); `functions/` has its own tsconfig with Workers types and is
  excluded from the root one. Local bundle check: `npx wrangler pages functions build --outdir /tmp/lnd-fn`. The
  AWS path below would need this endpoint moved to a Lambda or similar.
- AWS later: S3 (private) + CloudFront with OAC, the same `out/`, a CloudFront Function for `/` → `/es/` and for
  `index.html` resolution. Out of scope now; the static export keeps it possible.

## Content updates

Menu and price changes are edits to `src/data/*.ts` followed by a push; Cloudflare rebuilds in about 1–2 minutes.
A CMS can replace the data files later without touching components, because components only read typed data.
