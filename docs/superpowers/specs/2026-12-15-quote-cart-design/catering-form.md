# Catering inquiry form

Part of [Quote cart and catering inquiries](README.md).

## Page

- New page `/es/catering/` and `/en/catering/`, in the sitemap, with a nav item after Specials and a footer link.
  The builder checks the header still fits at lg (1024px); if not, the nav item goes to the mobile nav and footer
  only. (Claude's call.)
- Top copy: large orders and catering, **pickup only**; the restaurant cooks, the customer picks up; no setup or
  service at events (owner). Phone shown as the alternative.

## Form

| Field | Required | Notes |
|---|---|---|
| Name | yes | max 100 |
| Phone | yes | free text, max 30 |
| Email | no | becomes Reply-To |
| Pickup date | yes | `<input type="date">`; earliest date = today + 4 days (America/New_York; owner, 2026-12-15; fact `cateringLeadDays` in `restaurant.ts`); closed dates (`restaurant.closedDates`) rejected in form and Function (Claude's call) |
| Pickup time | no | free text, max 30 |
| Approx. people | no | integer 1 to 1000 |
| Message | yes | max 2000 |
| Attach my quote | shown only with a non-empty cart | checked by default; shows the quote summary |
| Honeypot | hidden | a filled honeypot is accepted silently and dropped |

- Turnstile widget (managed mode) above the button. "Enviar" is disabled while sending.
- Success: the form is replaced by "Recibimos tu consulta. Te contactamos pronto." The cart is not cleared.
- Error (network, 4xx, 5xx): a message with the phone number; the typed data stays in the form.
- Without JS: the form is not rendered; a `<noscript>` line gives the phone number and email.
- Locale of the page is sent; the email to the restaurant is always in Spanish (staff language), with the visitor's
  language noted. (Claude's call.)

## Pages Function

- `functions/api/catering.ts` (Cloudflare Pages Functions; the site deploys by Git integration, so a `functions/`
  folder at the repo root ships with it). `POST` JSON only; other methods 405.
- Steps: parse and validate (same limits as the form; 400 on failure) → verify the Turnstile token with Cloudflare's
  `siteverify` (403 on failure) → if cart lines came, recompute the quote with `src/lib/quote.ts` from the menu data
  and ignore any prices sent → send one email via the Resend API → 200 `{ ok: true }`; a Resend failure is 502.
- Email: to `restaurant.email`; from `Sitio web La Nueva Delicia <web@lanuevadelicia.com>`; Reply-To the visitor's
  email when given; subject `Catering: {name}, {pickup date}`; plain-text body with all fields and, when attached, the
  quote lines and totals as the panel shows them.
- No storage: the email is the record. No auto-reply to the visitor (avoids the form being used to send mail to
  strangers). (Claude's call.)
- Limits (Claude's call, Task 6): body over 32 KB is 400; the JSON object is strict (unknown keys, price fields
  included, are 400); name, phone, pickup time and cart choices may not contain line breaks (no header injection);
  the pickup date must be a real `YYYY-MM-DD`, at least `cateringLeadDays` after today in New York, not a closed date
  and at most 365 days ahead. Error codes: `invalid`, `format`, `tooSoon`, `closed`, `tooFar` (400), `turnstile`
  (403), `send` (502), `method` (405). Optional fields that are empty are omitted by the form (an empty `email` is
  400).
- After the totals the email repeats the panel's note: to-go orders add `toGoFeeCents` per item (not in the totals).
- The handler is written as a pure function taking `env` and a `fetch`, so Vitest can test it with mocked Turnstile and
  Resend responses.

## Before setup, and builds without keys

- The form renders only when the build has `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Without it, `/catering/` shows the same
  page with the phone number and email instead of the form, and the cart's catering link still works. So the cart can
  merge before the accounts exist, and nothing breaks if setup slips. (Claude's call.)
- Cloudflare's always-pass test site key is used only by the e2e build (an explicit e2e variable), never as a default:
  a production build must not ship the test key.

## Shared code in the Function (builder traps)

- `src/data/restaurant.ts` reads `process.env.NEXT_PUBLIC_SITE_URL` at load. A Pages Function has no `process`
  without `nodejs_compat`. The plan picks a fix (guard `typeof process`, or rates and email in a module the Function
  can import safely); the Function must not crash on load.
- `tsconfig.json` includes `**/*.ts` with the `dom` lib: `functions/` needs its own tsconfig with Workers types so
  `npm run typecheck` stays green.

## Headers and analytics

- `public/_headers` CSP: add `https://challenges.cloudflare.com` to `script-src` and `frame-src`. `connect-src 'self'`
  already covers `/api/catering`.
- Lighthouse CI: `/es/catering/` joins the URL list (with the form, Turnstile included); budgets must hold.
- Event `submit_catering`: `{ result: "ok" | "error", with_quote: "yes" | "no" }`. No personal data.

## Privacy page

New paragraph: what the form collects, that it goes by email to the restaurant through Resend (email provider), that
Cloudflare Turnstile checks for bots, that the site keeps no copy, and how to ask for deletion (`info@`).

## Setup (needs the repo owner)

Creating accounts and DNS records is not done without the repo owner's go-ahead (lab rule). One task in the plan,
marked Opus, done together:
1. Resend account (free tier: 3,000 emails/month). Add the domain `lanuevadelicia.com`; add the DNS records it gives
   in Cloudflare (DKIM `resend._domainkey`, and MX/SPF on the `send` subdomain). These do not touch the Hostinger
   MX, SPF or DKIM records of the apex, which must stay as they are (see `docs/handoff.md`).
2. Turnstile widget for `lanuevadelicia.com` and `lanuevadelicia.pages.dev` (free).
3. Cloudflare Pages secrets, production and preview: `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`. Build variable
   `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (public). Never in the repo or `.env.local` files that get committed.
4. Local and e2e use Cloudflare's published Turnstile test keys; e2e never calls Resend.
5. Smoke test on the branch preview deployment: one real inquiry reaches `info@` before merge.

## Testing

- Unit (handler): valid inquiry sends one email with the expected fields; missing required field 400; failed
  Turnstile 403; honeypot dropped with 200 and no email; tampered cart prices ignored (email shows menu prices);
  Resend failure 502.
- E2E: form renders in both locales; required-field validation; `page.route` mocks `/api/catering` for success and
  error; cart attachment shown only with a non-empty cart; noscript fallback.
- Manual: preview smoke test (setup step 5).

## Left to the builder

Form layout and copy within the tone of `messages/`, how the Function imports shared code (the Pages Functions
bundler), date-picker details.
