# Quote cart and catering inquiries: plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a to-go quote cart with register-exact totals, and a `/catering/` page whose form emails the restaurant.

**Architecture:** prices and rates live in `src/data/`; a pure `src/lib/quote.ts` computes the quote (browser and
Pages Function). The cart is a small localStorage store shared by client islands; server-rendered "Add" buttons are
wired by one client host per page (event delegation, like the dish dialog). The catering form posts JSON to a
Cloudflare Pages Function that checks Turnstile, recomputes the quote and sends one email through Resend.

**Tech Stack:** Next.js 16 static export, React 19, TypeScript, Tailwind 4, next-intl, zod, Vitest, Playwright,
Cloudflare Pages Functions, Resend HTTP API, Cloudflare Turnstile.

**Spec:** [`../../specs/2026-12-15-quote-cart-design/`](../../specs/2026-12-15-quote-cart-design/README.md)
(README, cart.md, catering-form.md). Branch: `quote-cart`.

**Acceptance for every task:** `npm run typecheck && npm run lint && npm test` pass, plus the task's own commands.
**Acceptance for the branch:** `npm run ci`, `CHROME_PATH=/usr/bin/google-chrome npx lhci autorun`, `npm run
check:ga` (alone), and the preview smoke test (Task 8).

## Routing

Main session: **Opus 5.5** (orchestrates).

| Task | What | Implementer | Reviewer | Why |
|------|------|-------------|----------|-----|
| 1 | Pricing facts and `quote.ts` | implementer-opus | reviewer-opus | Money math reused by the server |
| 2 | Cart store (localStorage) | implementer-sonnet | reviewer-opus | Interfaces and tests given |
| 3 | Add buttons and choice picker | implementer-sonnet | reviewer-opus | Pattern exists (dish dialog) |
| 4 | Cart button and quote panel | implementer-sonnet | reviewer-opus | Strings, layout and tests given |
| 5 | `/catering/` page (contact fallback), nav, privacy | implementer-sonnet | reviewer-opus | Static page work |
| 6 | Pages Function: validate, Turnstile, Resend | implementer-opus | reviewer-opus | Backend, secrets, shared code bundling |
| 7 | Catering form and Turnstile widget | implementer-sonnet | reviewer-opus | Contract fixed by Task 6 |
| 9 | Header cart button icon-only, no overlap (added 2026-12-16) | implementer-sonnet | reviewer-opus | Small layout fix, test given |
| 10 | `quote: false` items, set on sopa grande adicional (added 2026-12-16) | implementer-opus | reviewer-opus | Changes what the server prices |
| 8 | Accounts, secrets, DNS, preview smoke test | Opus 5.5 (main) with the owner | reviewer-opus (final branch review) | Cloud accounts and DNS need the owner's go-ahead |

Tasks: [tasks-cart.md](tasks-cart.md) (1 to 4), [tasks-catering.md](tasks-catering.md) (5 to 8).

## Global Constraints

- Facts only in `src/data/restaurant.ts`; never type a price, rate, phone or email in a component or a message.
- UI strings in `messages/es.json` and `messages/en.json` (same keys, a unit test checks it); client components get
  strings as props, no `useTranslations`.
- Money is integer cents everywhere; each rounding step rounds **up** to the cent.
- Tax 8.875% of the items subtotal; card surcharge 4% of the cash total, credit and debit; Zelle = cash; no tip
  anywhere. The $0.50 to-go fee is **not added** to the quote: only a note shows it (owner, 2026-12-15).
- No daily specials in the cart. Catering is pickup only; lead time 4 days; `restaurant.closedDates` rejected.
- Analytics through `track()` / `TrackedLink` with typed events; no prices or personal data in events.
- Header, mobile nav and bottom bar switch at `lg` (1024px).
- Secrets never in the repo: `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY` only in Cloudflare Pages settings.
  `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is public but set only in Pages build settings and the CI build (test key).
- Never put `NEXT_PUBLIC_GA_ID` in `.env.local`. Delete any `AGENTS.md` that `next dev` writes.
- Docs change in the same commit as code: spec 02 (facts), 03 (pages), 08 (events), `docs/handoff.md` at the end.
- English in code, comments and docs; the site copy is es/en.

## Review Focus

1. **A cart saved by an older version** (unknown item id, removed option, bad JSON, qty 0 or 500): the panel shows the
   valid lines and never crashes. Test: Task 2 `parseStored` cases and Task 4 e2e "stale line".
2. **Double click on "Enviar" or a slow network:** exactly one request, button disabled while sending. Test: Task 7
   e2e with a delayed route counting requests.
3. **A pickup date typed past the picker** (3 days ahead, January 1, a year and a day ahead): the Function answers
   400 and the form shows the error with the phone. Test: Task 6 unit cases, Task 7 e2e error path.
4. **A huge cart** (more than 50 distinct lines, qty 99): totals stay exact; the Function rejects more than 50 lines
   with 400. Test: Task 1 large-cart case, Task 6 unit case.
5. **Two tabs open:** adding in one tab updates the count in the other (storage event). Test: Task 2 unit case.
