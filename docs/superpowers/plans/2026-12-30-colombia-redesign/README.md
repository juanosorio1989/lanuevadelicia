# Colombia redesign: plan

**Goal:** the approved coffee-town look on every page with no functional change.
**Spec:** [`../../specs/2026-12-30-colombia-redesign-design/`](../../specs/2026-12-30-colombia-redesign-design/README.md).
Branch: `colombia-redesign`.

## Routing

| Task | What | Implementer | Reviewer | Why |
|------|------|-------------|----------|-----|
| 0 | Spec and plan | Opus 5.5 (main) | owner (plan approved) | Design |
| 1 | Tokens, fonts, buttons, eyebrow, palette | implementer-sonnet | reviewer-opus | Values given |
| 2 | Drawings as SVG files | implementer-sonnet | reviewer-opus | Port of the mockup code |
| 3 | Header, strip, footer, `PageHeader`, mobile bars | implementer-sonnet | reviewer-opus | Specified |
| 4 | Home | implementer-sonnet | reviewer-opus | Mockup is the reference |
| 5 | Menu, dish dialog, quote | implementer-sonnet | reviewer-opus | Styles only |
| 6 | Specials, story, visit, catering, privacy, 404 | implementer-sonnet | reviewer-opus | Styles only |
| 7 | Final branch review, Lighthouse, GA check, docs, preview for the owner | Opus 5.5 (main) | reviewer-opus | Release gate |

Order: one task at a time: implement, review, fix, re-review.

Tasks: [tasks-foundation.md](tasks-foundation.md) (1 to 3), [tasks-pages.md](tasks-pages.md) (4 to 7).

## Rules for every task

- No change to behavior, copy, facts, URLs, events, JSON-LD, `data-*` hooks, `id`s, test ids or ARIA, except where a task
  says so. Only new strings: `home.hero.greeting`.
- Keep `data-obscures`, `data-focus-box`, `data-focus-ring` and all focus rings working (CLAUDE.md). A focus ring must
  contrast 3:1 with its new background.
- Do not weaken a test. A test may change only if it asserts an old size, color or shape; list each one in the report
  with the reason.
- Read tokens, not hex values, in components. No inline scripts, no new dependency, no new client component.
- Look at your work: take screenshots at 390, 768, 1366 and 1900px wide and compare with the spec before reporting.
- Checks: every step of the `ci` script in `package.json`, independent steps in parallel (typecheck, lint, `npm test`;
  then the build with the test Turnstile key; then check:out, check:links and e2e; one after the other if they share a
  port). All exit 0.
- Docs in the same commit. Never touch `.superpowers/`, push or merge.
