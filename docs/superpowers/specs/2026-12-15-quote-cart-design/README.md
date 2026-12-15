# Quote cart and catering inquiries (2026-12-15)

Owner request: visitors build a cart from the menu and see a real quote at the moment, with the same numbers the
register prints. No online payment now. Visitors planning catering or a large order send an inquiry from a real form.
Online payment and WhatsApp come later and must not need a rewrite.

## Pages

- [cart.md](cart.md): business facts (receipt, to-go fee, tax, card surcharge), pricing, the cart and quote panel.
- [catering-form.md](catering-form.md): the `/catering/` page, its form, the Pages Function that emails
  `info@lanuevadelicia.com`, setup and secrets.

## Intent

- **Cart:** anyone sees the real cost of a to-go order before calling or coming in. Ordering for now stays a phone
  call (owner: "si van a pedir, mejor que se comuniquen en el momento").
- **Catering inquiries:** people planning an event or a large order leave their details and question; the restaurant
  answers. **Pickup only**: the restaurant cooks, the customer picks up; no setup or service at events (owner,
  2026-12-15).

Success: the quote equals the register's receipt for the same items; no catering inquiry is lost.

## Goals, non-goals, anti-goals

- Goals: add menu items (with their choices) to a cart; see to-go fee, subtotal, tax, cash total and card total; send a
  catering inquiry by form, with the cart attached when there is one.
- Non-goals (now): online payment, WhatsApp, accounts, a database, order status, delivery fee, tips, daily specials
  in the cart (owner), event services.
- Anti-goals: a quote that differs from the receipt; prices copied outside `src/data/`; a visitor thinking the quote
  is a placed order; a lost inquiry without the visitor knowing; collecting more personal data than the restaurant
  needs to answer.

## Approaches

Cart (pricing and display): **client-side cart in localStorage, prices from `src/data/`** (picked). Alternatives
dropped: a third-party online ordering system (that is online selling, and app prices differ).

Catering inquiry delivery (owner picked A, 2026-12-15):
- **A. Real form → Cloudflare Pages Function → email via Resend (picked).** "Enviar" button with an on-page
  confirmation; Turnstile against spam. $0 on free tiers. Needs a Resend account, DNS records for the sending domain
  and two secrets. The same Function setup later carries online payment.
- B. A button that opens the visitor's email app (`mailto:`). Free, no server, but phones without a mail app lose
  inquiries. Rejected.
- C. A form service (Formspree, Web3Forms). Customer data through another company, free-tier limits and branding.
  Rejected.

Later, payment: a Pages Function recomputes the total from the menu data (never trusts the browser) and asks the
processor (Stripe or Square; the restaurant uses neither today) for a checkout link.

## Open (owner)

- Confirm the rounding with a second receipt that has 3 or more items (the first had one item).
- Card networks generally restrict surcharges on debit cards, and New York requires showing the card price when a
  surcharge applies. The site shows what the restaurant charges; the owner should confirm with their card processor.
  Not legal advice.
- Catering lead time: how many days ahead a pickup must be booked.
- The `info@` mailbox is a Hostinger "Starter Business Email Trial" ($7.08, auto-renews 2027-11-12): confirm it keeps
  running after the trial, since every inquiry goes only there.
- Account setup in [catering-form.md](catering-form.md#setup-needs-the-repo-owner): Resend, Turnstile, secrets.
