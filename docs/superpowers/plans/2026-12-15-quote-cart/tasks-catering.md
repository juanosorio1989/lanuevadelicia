# Tasks 5 to 8: catering

Part of [the plan](README.md). Spec: [catering-form.md](../../specs/2026-12-15-quote-cart-design/catering-form.md).

## Task 5: `/catering/` page with the contact fallback

**Files:**
- Create: `src/app/[locale]/catering/page.tsx`, `src/components/catering/CateringContact.tsx` (server)
- Modify: `src/lib/seo.ts` (`PagePath` + `"catering"`, in `pagePaths`, so in the sitemap),
  `src/components/layout/nav-items.ts` (`{ key: "catering", href: "/catering" }` after specials),
  `src/components/layout/Footer.tsx` (link), `src/app/[locale]/visit/page.tsx` (the `events` line links to
  `/catering/`), `src/app/[locale]/privacy/page.tsx` (two paragraphs), `messages/*.json` (`nav.catering`,
  `meta.catering`, `catering.*`, `privacy.*`), `lighthouserc.json` and `lighthouserc.simulate.json` (add
  `/es/catering/` to `url` and to the `matchingUrlPattern`), tests `tests/e2e/pages.spec.ts`, `tests/e2e/seo.spec.ts`
  if it lists pages, spec 03 (new page section)

**Interfaces (produces):** the page renders `<CateringContact />` always below the intro, and a slot
`{siteKey ? <CateringFormSlot /> : null}` where `siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY`. In this task
the slot is `null` (Task 7 fills it). The contact block shows the phone (`TrackedLink`, `click_call`, location
`visit`) and `restaurant.email` as a `mailto:` link.

Copy (es / en), namespace `catering`: `title` "Catering y pedidos grandes" / "Catering and large orders";
`intro` "Preparamos tu pedido para eventos, reuniones y celebraciones. Solo para recoger en el restaurante: no
hacemos montaje ni servicio en el lugar del evento." / "We cook your order for events, gatherings and celebrations.
Pickup at the restaurant only: we do not set up or serve at the event."; `lead` "Pide con al menos {days} días de
anticipación." / "Order at least {days} days ahead." (`days` from `restaurant.cateringLeadDays`); `contact`
"Llámanos o escríbenos:" / "Call or write to us:". `nav.catering` "Catering" in both. Privacy: one paragraph on the
cart ("se guarda solo en tu navegador") and one on the form (collected fields, sent by email to the restaurant
through Resend, Cloudflare Turnstile checks for bots, the site keeps no copy, deletion requests to the email).

- [ ] **Step 1: failing e2e** in `pages.spec.ts`: `catering (es)` shows the title, "Solo para recoger", "4 días",
  the phone link and the email link; `catering (en)` same in English; the nav has a Catering link at 1280px and the
  header does not overflow (`document.documentElement.scrollWidth <= innerWidth` at 1024px); visit page "events" line
  links to `/es/catering/`; sitemap contains `/es/catering/` and `/en/catering/`.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. If the header overflows at 1024px, move the Catering link out
  of `NavLinks` (desktop) and keep it in the mobile nav and footer; record it in spec 03.
- [ ] **Step 4:** `npm run build && npm run check:out && npm run check:links && npx playwright test` → PASS;
  `CHROME_PATH=/usr/bin/google-chrome npx lhci autorun` → PASS.
- [ ] **Step 5:** commit `feat: catering page with contact details`.

## Task 6: Pages Function

**Files:**
- Create: `src/lib/catering.ts`, `src/lib/catering-handler.ts`, `functions/api/catering.ts`,
  `functions/tsconfig.json`, `tests/unit/catering.test.ts`, `tests/unit/catering-handler.test.ts`
- Modify: `tsconfig.json` (`"exclude": ["node_modules", "functions"]`), `package.json` (devDependencies `wrangler`,
  `@cloudflare/workers-types`; script `"typecheck": "tsc --noEmit && tsc --noEmit -p functions"`), spec
  `catering-form.md` only if a decision changes

**Interfaces:** consumes `QuoteLine`, `computeQuote`, `formatCents`, `formatPercent` (Task 1), `restaurant`. Produces:
```ts
// src/lib/catering.ts (no DOM, no Next)
export const cateringRequestSchema: z.ZodType<CateringRequest>; // zod 4, strict object
export type CateringRequest = {
  name: string;          // trimmed, 1..100, no \r or \n
  phone: string;         // trimmed, 7..30, no \r or \n
  email?: string;        // valid email, max 200
  pickupDate: string;    // "YYYY-MM-DD"
  pickupTime?: string;   // max 30, no \r or \n
  people?: number;       // integer 1..1000
  message: string;       // trimmed, 1..2000
  locale: "es" | "en";
  lines?: QuoteLine[];   // max 50
  website: string;       // honeypot; must be present, any value
  turnstileToken: string;// 1..2048
};
export function earliestPickupDate(now: Date, leadDays?: number): string; // NY calendar date + leadDays, "YYYY-MM-DD"
export function pickupDateError(date: string, now: Date): "format" | "tooSoon" | "closed" | "tooFar" | null;
//   tooFar = more than 365 days after today (NY); closed = matches restaurant.closedDates
export function buildCateringEmail(req: CateringRequest, now: Date): { subject: string; text: string };
//   Spanish always; subject `Catering: ${name}, ${pickupDate}`; body lists every field, the visitor's language,
//   and when lines resolve: each line (Spanish name, choices, qty × unit = total) and the totals from computeQuote.

// src/lib/catering-handler.ts
export type CateringEnv = { RESEND_API_KEY: string; TURNSTILE_SECRET_KEY: string };
export async function handleCatering(req: Request, env: CateringEnv, deps: { fetch: typeof fetch; now: () => Date }): Promise<Response>;

// functions/api/catering.ts
export const onRequestPost: PagesFunction<CateringEnv> = (ctx) =>
  handleCatering(ctx.request, ctx.env, { fetch, now: () => new Date() });
```

Handler order and responses (JSON bodies `{ ok: true }` or `{ ok: false, error: "<code>" }`):
1. Body over 32 KB or not JSON → 400 `invalid`. Schema failure → 400 `invalid`.
2. `website` not empty → 200 `{ ok: true }`, no Turnstile call, no email.
3. `pickupDateError` not null → 400 with that code.
4. Turnstile: `POST https://challenges.cloudflare.com/turnstile/v0/siteverify` form body `secret`, `response`,
   `remoteip` (header `CF-Connecting-IP` when present). `success !== true` or fetch error → 403 `turnstile`.
5. Resend: `POST https://api.resend.com/emails`, `Authorization: Bearer ${RESEND_API_KEY}`, JSON `{ from:
   "Sitio web La Nueva Delicia <web@lanuevadelicia.com>", to: [restaurant.email], reply_to: email (only if given),
   subject, text }`. Non-2xx or fetch error → 502 `send`. Otherwise 200 `{ ok: true }`.
Prices sent by the client are never read (the schema has no price fields; unknown keys fail the strict schema).

- [ ] **Step 1: failing tests.** `catering.test.ts`: `earliestPickupDate(new Date("2026-12-15T15:00:00Z"))` →
  `"2026-12-19"`; at `2026-12-16T03:00:00Z` (still Dec 15 in NY) → `"2026-12-19"`; `pickupDateError` → `"tooSoon"`
  for 2026-12-18, `null` for 2026-12-19, `"closed"` for 2027-01-01, `"tooFar"` for 2027-12-16, `"format"` for
  `"19/12/2026"`; schema rejects a name with `\n`, 51 lines, `people: 0`, an extra key `price`; email text contains
  "Mini Bandeja Paisa", "$17.00", "$1.51", "$18.51", "$19.26" and the to-go note for one mini-bandeja line and no `lines` section without lines.
  `catering-handler.test.ts` with a fake `fetch` recording calls: valid request → 200, exactly 2 calls (siteverify,
  Resend), Resend body has `to: ["info@lanuevadelicia.com"]`, `reply_to` set only with an email; honeypot → 200 and
  0 calls; missing `name` → 400 and 0 calls; date too soon → 400 `tooSoon`; Turnstile `success:false` → 403 and no
  Resend call; Resend 500 → 502; non-JSON body → 400.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement; `functions/tsconfig.json` extends nothing, `lib: ["es2022"]`,
  `types: ["@cloudflare/workers-types"]`, `paths: { "@/*": ["../src/*"] }`, `include: ["./**/*.ts"]`.
- [ ] **Step 4:** `npx vitest run tests/unit/catering.test.ts tests/unit/catering-handler.test.ts` → PASS;
  `npm run typecheck` → PASS; bundling check `npx wrangler pages functions build --outdir /tmp/lnd-fn` → exit 0 (the
  `@/` imports resolve; if they do not, switch the handler chain to relative imports and record it here).
- [ ] **Step 5:** commit `feat: catering inquiry Pages Function`.

## Task 7: catering form

**Files:**
- Create: `src/components/catering/CateringForm.tsx` (client), `tests/e2e/catering.spec.ts`,
  `tests/e2e/fixtures/turnstile-stub.js`
- Modify: `src/app/[locale]/catering/page.tsx` (slot renders the form), `public/_headers` (CSP: add
  `https://challenges.cloudflare.com` to `script-src` and `frame-src`), `src/lib/analytics.ts`, `messages/*.json`,
  `package.json` (`ci` builds with `NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA`, Cloudflare's public
  always-pass test key), `.github/workflows/ci.yml` only if it builds outside `npm run ci`, spec 08

**Interfaces:** consumes `CateringRequest`, `earliestPickupDate` (Task 6), `useQuoteLines`, `computeQuote`,
`formatCents` (Tasks 1 and 2). Produces `CateringForm` props `{ siteKey: string; locale: Locale; strings:
CateringFormStrings }`; analytics `submit_catering: { result: "ok" | "error"; with_quote: "yes" | "no" }`.

Behavior:
- Fields and limits as in `CateringRequest`; native `required`, `maxLength`, `type="email"`, `type="date"` with `min`
  = `earliestPickupDate(new Date())` computed on the client after mount. Honeypot `website`: visually hidden,
  `tabIndex={-1}`, `autoComplete="off"`, `aria-hidden`.
- Turnstile: load `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` once, then
  `window.turnstile.render(container, { sitekey, language: locale, callback, "expired-callback" })`. "Enviar" stays
  disabled until a token exists and while sending.
- With a non-empty cart: checkbox `attach` (checked) and a read-only summary (lines and card/cash totals). Sent
  `lines` only when checked.
- Submit: `fetch("/api/catering", { method: "POST", headers: { "content-type": "application/json" }, body })`. 200 →
  replace the form with `success`. Other → show `error` (with the phone link), keep the fields, reset Turnstile.
  `tooSoon` / `closed` codes show `dateError` next to the date field instead.

Messages, namespace `catering` (add to Task 5's): `name` "Nombre" / "Name"; `phone` "Teléfono" / "Phone"; `email`
"Correo (opcional)" / "Email (optional)"; `date` "Fecha para recoger" / "Pickup date"; `time` "Hora (opcional)" /
"Time (optional)"; `people` "Personas (aprox.)" / "People (approx.)"; `message` "¿Qué necesitas?" / "What do you
need?"; `attach` "Adjuntar mi cotización" / "Attach my quote"; `send` "Enviar" / "Send"; `sending` "Enviando…" /
"Sending…"; `success` "Recibimos tu consulta. Te contactamos pronto." / "We got your inquiry. We will contact you
soon."; `error` "No se pudo enviar. Llámanos al {phone}." / "It could not be sent. Call us at {phone}."; `dateError`
"Elige una fecha con al menos {days} días de anticipación, en un día que abrimos." / "Pick a date at least {days}
days ahead, on a day we are open.".

- [ ] **Step 1: failing e2e** in `tests/e2e/catering.spec.ts`. Every test routes
  `https://challenges.cloudflare.com/**` to `fixtures/turnstile-stub.js` (defines `window.turnstile.render` that
  calls `callback("test-token")` and `reset`), and routes `/api/catering`:
  - `success`: fill required fields, date = min → POST body has the fields, `turnstileToken: "test-token"`, no
    `lines`; success text shown.
  - `with quote`: add mini-bandeja in the menu first → summary shows "$19.26"; body `lines` has it; unchecking
    removes `lines`.
  - `error`: route answers 502 → error text with the phone link; fields keep their values.
  - `date error`: route answers 400 `{error:"tooSoon"}` → `dateError` shown.
  - `double submit`: route delays 1 s; click "Enviar" twice → exactly 1 request.
  - `en`: labels in English. `noscript`: with JS off the contact block is visible and no form.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** `npm run ci` → PASS; `CHROME_PATH=/usr/bin/
  google-chrome npx lhci autorun` → PASS; `npm run check:ga` → PASS.
- [ ] **Step 5:** commit `feat: catering form with Turnstile`.

## Task 8: accounts, secrets and preview smoke test (main session, with the owner)

Nothing here runs without the owner's go-ahead in chat for each account and DNS change.

- [ ] Resend: account, add domain `lanuevadelicia.com`, copy the DNS records it shows; add them in Cloudflare DNS as
  **DNS only**. Check the apex MX, SPF, DKIM and `_dmarc` records for Hostinger are unchanged (list in
  `docs/handoff.md`). Wait for Resend "Verified". Create an API key with "sending access" for this domain only.
- [ ] Turnstile: widget "La Nueva Delicia catering", mode Managed, hostnames `lanuevadelicia.com`,
  `lanuevadelicia.pages.dev`.
- [ ] Cloudflare Pages settings, Production and Preview: secrets `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`; build
  variable `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. The owner pastes the values; never echoed in chat or logs.
- [ ] Push `quote-cart`; on the preview URL send one real inquiry with an attached quote; confirm it arrives at
  `info@lanuevadelicia.com` with the right totals and Reply-To. Send one with a too-soon date via devtools → 400.
- [ ] Final branch review (reviewer-opus), fixes, then `docs/handoff.md` (done, commits, setup state, open items),
  merge to `main`, push.

### Decision 2026-12-16: Turnstile recovery fix (Opus)

The pre-merge one-liner (`callback` also calls `setFailed(false)`) was blocked by Sonnet: after a failed submit the form
resets the widget, the reset issues a new token through `callback`, and the one-liner hid that submit's phone fallback
(two catering e2e tests failed). Fix as implemented: widget errors (`error-callback`, script load failure) set a separate
`widgetFailed` state that `callback` clears; submit errors keep `failed`, which only a new submit clears. The alert shows
when either is set. Test: "failure message clears when Turnstile recovers" in `tests/e2e/catering.spec.ts`.
