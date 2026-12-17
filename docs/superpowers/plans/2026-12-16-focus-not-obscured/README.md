# Focus not obscured Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keyboard focus never ends up under the sticky header, the `/menu/` toolbar or the bottom bar (WCAG 2.2
2.4.11), on every page.

**Architecture:** The bars are marked with `data-obscures="top" | "bottom"`. A client component mounted once in the
locale layout listens to `focusin`, waits one frame for the browser's own scroll, measures the bars and scrolls the
page by the overlap that a pure, unit-tested function computes.

**Tech Stack:** Next.js 16 static export, React 19, TypeScript, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-16-focus-not-obscured-design/README.md`

**Branch:** `focus-not-obscured`.

## Routing

| Task | What | Implementer | Reviewer | Why |
|------|------|-------------|----------|-----|
| 1 | `revealDelta` pure function + unit tests | implementer-sonnet | reviewer-opus | Small, fully specified |
| 2 | Bar markers, `FocusReveal` component, layout mount, e2e, handoff | implementer-sonnet | reviewer-opus | DOM wiring, specified |
| 3 | `npm run ci`, Lighthouse, merge, push | Opus 5.5 (main) | — | Acceptance and merge |
| Final | Branch review | — | reviewer-opus | Lab rule |

Main session: Opus 5.5 (orchestrates).

## Global Constraints

- No change to anchor jumps: `--menu-sticky-offset`, section `scroll-margin`, the hash re-scroll in `MenuToolbar`,
  `TodayHighlighter` and `SpecialDayCard` stay as they are.
- No hard-coded bar heights: measure with `getBoundingClientRect()` when the frame runs.
- Air under/over the bars: 0.25rem, read from the root font size (`0.25 * parseFloat(getComputedStyle(html).fontSize)`).
- Only keyboard focus scrolls: the target must match `:focus-visible`.
- Docs change in the same commit as code. English only. No new dependencies.

## Review Focus

1. Focus inside a bar (search box, chips, header links, bottom bar links): the page must not move (Task 2 test).
2. Tab inside an open dialog (dish dialog): the page behind must not move (Task 2 test).
3. Desktop (`lg` and up): the bottom bar is `display: none`; its zero rect must not count as a bottom edge (Task 2
   desktop test passes only if ignored).
4. 20px root font: air scales with the root font size (Task 2 test runs the menu case at 20px).
5. Mouse click on a control: no extra scroll (`:focus-visible` gate; reviewer reads the code, no test).

---

### Task 1: `revealDelta`

**Files:**
- Create: `src/lib/focus-reveal.ts`
- Test: `tests/unit/focus-reveal.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type Edges = { top: number; bottom: number }; // viewport px: lowest bottom of top bars, highest top of bottom bars
  export function revealDelta(target: { top: number; bottom: number }, edges: Edges, air: number): number;
  ```
  Returns the `window.scrollBy` top delta (negative = up, 0 = leave it). Rule: if `target.top < edges.top + air` →
  `target.top - (edges.top + air)`; else if `target.bottom > edges.bottom - air` →
  `Math.min(target.bottom - (edges.bottom - air), target.top - (edges.top + air))`; else `0`.

- [ ] **Step 1: Write the failing tests** (`describe("revealDelta")`, edges `{ top: 100, bottom: 700 }`, air `4`
  unless noted):
  - inside: `{ top: 200, bottom: 240 }` → `0`
  - under the top bar: `{ top: 50, bottom: 90 }` → `-54`
  - behind the bottom bar: `{ top: 680, bottom: 720 }` → `24`
  - taller than the gap: `{ top: 300, bottom: 1300 }` → `196` (top aligns under the top edge)
  - tall and under the top bar: `{ top: 50, bottom: 1300 }` → `-54`
  - no bars, edges `{ top: 0, bottom: 800 }`: `{ top: 10, bottom: 50 }` → `0`
- [ ] **Step 2: Run** `npx vitest run tests/unit/focus-reveal.test.ts` → FAIL (module not found).
- [ ] **Step 3: Implement** `revealDelta` with a doc comment.
- [ ] **Step 4: Run** `npx vitest run tests/unit/focus-reveal.test.ts` → 6 passed; `npm run typecheck` and
  `npm run lint` clean.
- [ ] **Step 5: Commit** `feat: revealDelta for focus hidden by sticky bars`.

### Task 2: Mark the bars and wire `FocusReveal`

**Files:**
- Create: `src/components/layout/FocusReveal.tsx`
- Modify: `src/components/layout/HeaderShell.tsx` (`<header>` gets `data-obscures="top"`),
  `src/components/menu/MenuToolbar.tsx` (root sticky div gets `data-obscures="top"`),
  `src/components/layout/MobileActionBar.tsx` (`<nav>` gets `data-obscures="bottom"`),
  `src/app/[locale]/layout.tsx` (render `<FocusReveal />` once inside `<body>`, after `<MobileActionBar />`),
  `docs/handoff.md`
- Test: `tests/e2e/focus.spec.ts`

**Interfaces:**
- Consumes: `revealDelta`, `Edges` from `@/lib/focus-reveal` (Task 1).
- Produces: `export function FocusReveal(): null` ("use client"). In `useEffect`, a `focusin` listener on `document`
  (removed on cleanup). For the target: skip unless it is an `Element` matching `:focus-visible`, not inside
  `[data-obscures]`, not inside `dialog`. Then in `requestAnimationFrame`: edges = top: max `bottom` of
  `[data-obscures="top"]` bars that are visible (non-zero rect) and stuck (`|rect.top - parseFloat(getComputedStyle(bar).top)| <= 1`),
  else 0; bottom: min `top` of visible `[data-obscures="bottom"]` bars, else `window.innerHeight`. Skip if focus
  moved meanwhile (`document.activeElement !== target`). If the delta is non-zero,
  `window.scrollBy({ top: delta, behavior: "instant" })`.

- [ ] **Step 1: Write the failing e2e tests** in `tests/e2e/focus.spec.ts`. Test helper `check(page)`: after two
  animation frames, read the active element's rect and the edges (header and toolbar bottoms when stuck as above;
  bottom bar top if visible, else `innerHeight`), and unless the active element is inside `[data-obscures]` or
  `dialog`, `expect(rect.top).toBeGreaterThanOrEqual(top - 1)` and
  `expect(rect.bottom).toBeLessThanOrEqual(bottom + 1)`.
  - `menu: Shift+Tab back through items stays clear of the sticky stack` at 1280x800, 390x844 and 1280x800 with a
    20px root font (the `addInitScript` pattern from `menu.spec.ts`): goto `/es/menu/`, wait for the searchbox,
    `scrollTo(0, scrollHeight / 2)`, wait 300ms, focus (via `el.focus()`) the first `main [data-item] button` whose
    top is below the viewport middle, then 12 × (`Shift+Tab`, `check`).
  - `home 390px: Tab forward stays clear of the bottom bar`: 390x844, goto `/es/`, 25 × (`Tab`, `check`).
  - `focus inside the toolbar does not move the page`: 390x844 on `/es/menu/`, scroll deep as above, focus the
    searchbox, record `scrollY`, press `Tab` (focus goes to the first chip), wait two frames: `scrollY` unchanged and
    the active element is inside `[data-testid=menu-toolbar]`.
  - `Tab inside the dish dialog does not move the page`: 390x844 on `/es/menu/`, scroll deep, focus a dish card's
    open button, press `Enter`, record `scrollY`, 3 × `Tab`: `scrollY` unchanged.
- [ ] **Step 2: Run** `npm run build && npx playwright test tests/e2e/focus.spec.ts` → the Shift+Tab and Tab-forward
  cases FAIL (focus lands under a bar). If any of them passes before the change, make the case stricter (more presses,
  another start point) until it fails, and note why in the test.
- [ ] **Step 3: Implement** the markers, `FocusReveal` and the layout mount.
- [ ] **Step 4: Run** `npm run build && npx playwright test tests/e2e/focus.spec.ts tests/e2e/menu.spec.ts
  tests/e2e/specials.spec.ts tests/e2e/dish.spec.ts` → all pass; `npm run typecheck`, `npm run lint`, `npm test` clean.
- [ ] **Step 5: Docs.** `docs/handoff.md`: remove the "WCAG 2.2 2.4.11 Focus Not Obscured" open item; add a Done line
  (date 2026-12-16, spec path, one sentence on the `focusin` approach and the `data-obscures` markers, and that a new
  sticky or fixed bar must carry `data-obscures`). Add that last rule to the "Working rules" of the repo `CLAUDE.md`.
- [ ] **Step 6: Commit** `feat: keep keyboard focus clear of sticky bars` (code, tests and docs together).

### Task 3: Acceptance and merge (Opus 5.5)

- [ ] `npm run ci` → green.
- [ ] `CHROME_PATH=/usr/bin/google-chrome npx lhci autorun` → budgets met.
- [ ] Final reviewer-opus branch review; fix findings via implementer-sonnet; re-review.
- [ ] Merge into `main`, push (Cloudflare rebuilds production); update the memory resume point.
