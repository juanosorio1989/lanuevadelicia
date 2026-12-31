# Handoff

Updated 2026-12-30.

## Done

- Website MVP merged into `main` 2026-11-12 (spec `docs/superpowers/specs/2026-11-12-website-design/`, plan
  `docs/superpowers/plans/2026-11-12-website/`). Owner copy to review: `docs/content/copy-review.md`.
- `site-improvements` (merged into `main` 2026-11-17, cc39d41; spec `docs/superpowers/specs/2026-11-15-menu-search-design/`, plan
  `docs/superpowers/plans/2026-11-15-menu-search/`): menu search and sticky toolbar with swipe hint, phone orders and
  delivery range, gallery hidden from nav and sitemap, reservations by phone, closed every January 1, and
  `allowedDevOrigins` for phone testing. Tasks reviewed; final branch review fixes applied. Merged.
- 2026-11-17 (spec `docs/superpowers/specs/2026-11-17-hours-logo-design/`): happy hour is its own card under the hours
  table ("Horario" label added) and the closed-dates note is hidden everywhere (January 1 logic and JSON-LD stay).
- 2026-11-17: header scroll state uses hysteresis (on past 80px, off below 8px) to stop a flicker loop caused by
  scroll anchoring while the header shrinks; hours title is now a table caption, hidden on `/visit/`.
- 2026-11-17: "Inicio / Home" added as the first nav item (header, mobile panel, footer); in `main`, merged 2026-11-17.
- 2026-11-17 (spec `docs/superpowers/specs/2026-11-17-menu-descriptions-design/`): 12 menu descriptions filled from Uber
  Eats (sides, desserts, three drinks); 48 of 138 items had one then (88 of 139 since 2026-11-22). Owner proof list: `docs/content/menu-review.md`.
- 2026-11-17 (spec `docs/superpowers/specs/2026-11-17-root-rewrite-design/`): `/` serves the
  Spanish home with a 200 rewrite instead of a 302 (saves ~1.5 s LCP); nav and language switch treat `/` as `/es/`.
  Verified on the branch preview; merged 2026-11-17.
- `npm run ci` green; Lighthouse mobile budgets met.
- 2026-11-17: PageSpeed Insights mobile on production: `/` perf 99 (LCP 2.3 s), `/es/menu/` perf 100 (LCP 1.0 s);
  Q12 closed. Local Lighthouse is too noisy on the home network to judge LCP; use PSI.
- 2026-11-17 (spec `docs/superpowers/specs/2026-11-17-menu-pdf-design/`): `/menu` and `/menu/` 302 to
  the PDF (the owner's printed QR code; keep these lines, the QR code depends on them); the owner's PDF (`menu.pdf`, April 2026) is served at
  `/la-nueva-delicia-menu.pdf` and linked from both menu pages (GA4 `view_menu_pdf`); Baileys Brownie Martini added
  to Postres (menu now 139 items). Verified on the branch preview; merged 2026-11-17.
- `dish-dialog` (merged into `main` 2026-11-22; spec `docs/superpowers/specs/2026-11-22-dish-dialog-design/`, plan
  `docs/superpowers/plans/2026-11-22-dish-dialog/`): tapping a menu or home Favorites photo card opens a dialog with
  the full photo, description, category note, delivery buttons and call; gallery (still hidden) is a masonry of
  uncropped photos; storefront photos at natural height; 42 food descriptions (picada, empanaditas, choricriolla and
  bandeja paisa from the owner, the rest Claude's flavor lines for the owner to check). Drinks and cocktails
  descriptions wait for the owner. Verified on the branch preview; owner approved.
- `quote-cart` (merged into `main` 2026-12-17; spec `docs/superpowers/specs/2026-12-15-quote-cart-design/`, plan
  `docs/superpowers/plans/2026-12-15-quote-cart/`): quote cart (add from menu, Favorites and dish dialog; panel with
  subtotal, NY tax 8.875%, cash/Zelle and card +4% totals rounded up like the register; to-go $0.50 as a note only;
  no tips; no specials) and `/catering/` (pickup only, 4 days ahead) with a form posting to the Pages Function
  `functions/api/catering.ts` (zod, Turnstile, Resend → info@). Added 2026-12-16: header cart button is icon-only
  (the label overflowed the 1152px header at xl), `quote: false` items (set on sopa grande adicional, owner request),
  Turnstile widget failures tracked apart from submit failures. Fixed on the preview: the function called
  `deps.fetch(...)` as a method, which throws "Illegal invocation" on Workers (Resend was never reached; Node tests
  could not see it); now unbound, pinned by a unit test. Resend and siteverify failures log `name: message` / error
  codes, never secrets. Smoke test passed on the preview: a real inquiry with a quote reached info@, totals matched, Reply-To is the
  visitor. Emails first landed in spam; the owner added a webmail filter at info@ (From contains
  `web@lanuevadelicia.com` → Inbox), and a production inquiry on 2026-12-17 reached the inbox.
- 2026-12-16, branch `focus-not-obscured` (spec `docs/superpowers/specs/2026-12-16-focus-not-obscured-design/`): WCAG 2.2 2.4.11
  Focus Not Obscured. `FocusReveal` listens to `focusin` and scrolls just enough (`revealDelta`) to clear the bars
  marked `data-obscures="top"|"bottom"` (header, menu toolbar, mobile bottom bar), measured live. A new sticky or fixed
  bar must carry `data-obscures`; `"none"` exempts a fixed element over a bar (the skip link) without counting as a bar.
  `data-focus-box` marks the card container and `data-focus-ring` the link whose `::after` ring covers it, so the whole card is revealed for that link (other focusables measure themselves). Merged into `main` 2026-12-16.
- `quote-stepper` (merged into `main` 2026-12-17; spec `docs/superpowers/specs/2026-12-16-quote-stepper-design/`, plan
  `docs/superpowers/plans/2026-12-16-quote-stepper/`): a menu, home or dish-dialog dish already in the quote shows a
  `− n +` stepper in place of "Agregar" (same size, no layout shift); "−" lowers the only line or opens the panel when
  there are two or more. Verified on the branch preview on a phone.
- 2026-12-30, branch `new-year-hours` (plan `docs/superpowers/plans/2026-12-30-new-year-hours/`): one-off hours in
  `restaurant.specialHours` (closes 5:00 p.m. on 2026-12-31, closed 2027-01-01) drive the open badge and the JSON-LD; a
  notice above the hours table lists them from 7 days before and disappears by itself after each date. Must be in
  production before December 31. Task 1 merged into `main` 2026-12-30.
- 2026-12-30, branch `new-year-hours-2` (Task 2 of the same plan): happy hour ends at 4:00 p.m. on 2026-12-31
  (`specialHours[].happyHour`, start assumed 12:00 p.m.) and the same notice shows above the footer hours on every page.
  Merged into `main` 2026-12-30.
- 2026-12-30, branch `colombia-redesign` (spec `docs/superpowers/specs/2026-12-30-colombia-redesign-design/`, plan
  `docs/superpowers/plans/2026-12-30-colombia-redesign/`): built and reviewed on the branch; the final gate passed
  and the final branch review approved it on 2026-12-30. Owner approved; merged into `main` 2026-12-30.
- 2026-12-30, branch `closed-day-special`: on a closed day (January 1) the home shows the neutral specials teaser and
  `/specials/` marks no card and does not scroll; open tabs follow New York midnight. Reviewed and merged into
  `main` 2026-12-30.

- 2026-12-30, branch `search-and-catering` (plan `docs/superpowers/plans/2026-12-30-search-and-catering/`): menu search
  matches dishes in Spanish and English on both menu pages; the catering confirmation is scrolled into view and focused
  after sending.
  Reviewed and merged into `main` 2026-12-30.

## Deployed

- Cloudflare Pages project `lanuevadelicia` (created 2026-11-17), Git-connected to `main`: every push to `main`
  rebuilds production at https://lanuevadelicia.com (also https://lanuevadelicia.pages.dev; first build ~2 min).
  Build `npm run build`, output `out`. Production vars: `NODE_VERSION=22`, `NEXT_PUBLIC_GA_ID=G-W4XL44MY1C`,
  `NEXT_PUBLIC_SITE_URL=https://lanuevadelicia.com`. Preview vars: same minus `NEXT_PUBLIC_GA_ID`.
- Domain cutover 2026-11-17: nameservers on Cloudflare (registration stays at Hostinger). `lanuevadelicia.com` is a
  Pages custom domain (apex CNAME → `lanuevadelicia.pages.dev`, replaced the Hostinger WordPress A/AAAA). www → apex is
  the zone Redirect Rule "www to apex" (`http*://www.lanuevadelicia.com/*` → `https://lanuevadelicia.com/${2}`, 301,
  query kept); www is not a Pages custom domain. Mail stays on Hostinger: MX, SPF, `_dmarc` (p=none), DKIM
  `hostingermail-{a,b,c}._domainkey`, `autodiscover` and `autoconfig` must stay **DNS only** (they were proxied
  after the nameserver move, which broke DKIM; fixed 2026-11-17).

- Catering email (2026-12-16): Resend account separate from the developer's other projects, domain
  `lanuevadelicia.com` Verified (us-east-1), records in Cloudflare DNS, all DNS only: TXT `resend._domainkey`, CNAME
  `send` → `send.forge.rmta.net`, CNAME `rsend` → `rsend.forge.rmta.net`; Resend receiving off; the Hostinger MX, SPF,
  DKIM and `_dmarc` records are unchanged. API key: sending access, this domain only. Turnstile widget "La Nueva
  Delicia catering" (Managed; hostnames lanuevadelicia.com, lanuevadelicia.pages.dev). Pages Production and Preview:
  secrets `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, variable `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. A variable change only
  reaches the next deployment. Function logs: `npx wrangler pages deployment tail <deployment-id> --project-name
  lanuevadelicia` (wrangler is logged in; get the id from `wrangler pages deployment list`).

## Next

1. On https://lanuevadelicia.com: owner COPY-REVIEW (`docs/content/copy-review.md`,
   including the privacy/GA4 wording, now mentioning menu searches).
2. Google Search Console (domain property, DNS TXT in Cloudflare) and submit `https://lanuevadelicia.com/sitemap.xml`;
   set the Google Business Profile website to `https://lanuevadelicia.com/es/` (spec 08). The `ftp` DNS record was
   deleted 2026-11-17 (it pointed to the old Hostinger host and could not carry FTP while proxied).
3. Deferred nits: 80px logo: smallest srcset entry is 384w, enough up to DPR 4 (needs 320w); acceptable; mazamorra option price not in Menu JSON-LD (ruled out for now).
   No component render test for NavLinks/LanguageSwitch on `/` (helper `src/i18n/pathname.ts` is unit-tested; preview
   checked EN link and aria-current); any new `usePathname()` caller must use `localizedPathname`.

## Backlog (from the redesign reviews)

Found in the Task 5 and Task 6 reviews, not changed by the redesign; the owner decides.

- Menu below `lg`: after tapping a chip, the first swipe of the chip row highlights the previous category. Suggested
  fix: `stackBottom + 8` to `stackBottom + 36` at `src/components/menu/CategoryChips.tsx:77`, with an e2e test.
- Specials LCP: apart from the flyer `sizes` already fixed, today's card is only known after hydration.

## Open questions (owner)

- Search Console / Google Business Profile: which Google account owns the Search Console property (the repo
  owner's or the restaurant's GBP account)? Pending the owner (2026-11-17). Plan once decided: Domain property,
  verify with a DNS TXT record in Cloudflare, submit `https://lanuevadelicia.com/sitemap.xml`, set the GBP website to
  `https://lanuevadelicia.com/es/`.

See spec page 10: Q2 Place ID, Q5 transit, Q6 review highlights, Q7 calentado descriptions, Q9 vector logo. Answered 2026-11-15: Q3 reservations (by phone), Q4 holidays (closed January 1), Q8 photo permission (yes).
Storefront photos (day/night) arrived and are live as of 2026-11-17 (`/visit/`, `/our-story/`, gallery); interior
and team photos are still pending, no date. 12 Instagram dish photos added to menu cards.
Pork loin (`lomo-de-cerdo-a-la-parrilla-o-empanizado`): no photo until the owner sends a real one (2026-11-17); the
file in assets-inbox shows the breaded chicken breast.

- Q9: `assets-inbox/logo2.pdf` (2026-11-12) is a T-shirt "Made in Colombia" stamp. Its ring is vector, but the
  central plaque is raster (~980 px), so it does not answer Q9. The owner decided the stamp is for the T-shirt only,
  not the site. Still needed: the designer's original `.ai`/`.svg`/`.eps`.

## Notes

- To update the menu PDF, replace `public/la-nueva-delicia-menu.pdf` with the owner's new file (same name).
- `assets-inbox/` (~300 MB raw photos and the menu PDFs) and `.superpowers/` (mockups, SDD ledger) are gitignored
  and local only.
- Talk to the user in Spanish (they switch to English sometimes). Code and docs are English.
