# New Year hours (2026-12-31 and 2027-01-01)

Owner, 2026-12-30: on December 31, 2026 the restaurant closes at 5:00 p.m.; on January 1, 2027 it is closed.
Must be live before December 31.

| Task | What | Implementer | Reviewer | Why |
|------|------|-------------|----------|-----|
| 1 | One-off dated hours: badge, JSON-LD, self-expiring notice | implementer-sonnet | reviewer-opus | Small and fully specified |
| 2 | Happy hour until 4 p.m. on December 31; notice in the footer | implementer-sonnet | reviewer-opus | Small and fully specified |

## Decisions

- A one-off date is data (`restaurant.specialHours`), not a yearly rule: the owner said "this December 31".
  `closedDates` (every January 1) stays as it is.
- Opening on December 31 stays 9:00 a.m. (the owner only changed the closing time).
- The hours table would contradict the badge on those days, so a short notice shows above it from 7 days before each
  date and disappears by itself when the date passes (New York time). On 2026-11-17 the owner removed the permanent
  "closed January 1" note; this notice is temporary and only lists dates in `specialHours`. Claude's call.

## Task 1

**Data and types.** In `src/types/content.ts` add
`export interface SpecialHours { date: string; hours: { open: string; close: string } | null }` (`null` = closed all day)
and `specialHours: SpecialHours[]` to `Restaurant`. In `src/data/restaurant.ts`, after `closedDates`:

    specialHours: [
      { date: "2026-12-31", hours: { open: "09:00", close: "17:00" } },
      { date: "2027-01-01", hours: null },
    ],

In `src/data/schemas.ts` validate it (`z.iso.date()`, `hhmm`, nullable).

**`src/lib/hours.ts`.**
- `getOpenStatus(now, hours, timeZone?, closedDates?, specialHours: SpecialHours[] = [])`. For each day (today and the
  look-ahead loop) resolve one rule: a `specialHours` entry for that ISO date wins (`null` = closed), then `closedDates`,
  then the weekly rule.
- `upcomingSpecialHours(now: Date, specialHours: SpecialHours[], withinDays = 7): SpecialHours[]`: entries whose date is
  from today to today + `withinDays` in New York, ascending.
- Share the ISO date formatting with `nextClosedDates`; do not duplicate it.

**`src/components/shared/OpenStatusLive.tsx`.** Pass `restaurant.specialHours`.

**Notice.** New client component `src/components/shared/SpecialHoursLive.tsx`, same `useSyncExternalStore` pattern as
`OpenStatusLive` (nothing on the server; strings as props). `HoursTable` renders it directly above the table, so it shows
on the home visit block and `/visit/`. Markup: `<div data-testid="special-hours">` with a bold title and a `<ul>`, one
line per date. Style with existing tokens: `mb-3 rounded-lg bg-sand-100 px-3.5 py-3 text-sm text-charcoal-900`.
Messages, namespace `hours`:

| Key | es | en |
|-----|----|----|
| `specialTitle` | Horario especial | Special hours |
| `specialOpen` | {date}: {open} – {close} | {date}: {open} – {close} |
| `specialClosed` | {date}: cerrado | {date}: closed |

`{date}` is weekday, day and month, e.g. "Jueves 31 de diciembre" / "Thursday, December 31". Build it in
`src/lib/format.ts` from the ISO date in UTC so the machine zone cannot shift it; es has no comma and is capitalized.

**`src/lib/seo.ts`.** `specialOpeningHoursSpecification` = the next two closed dates plus every `specialHours` entry dated
today or later, one entry per date (`specialHours` wins), ascending. A day with hours uses its `opens`/`closes`; a closed
day keeps `00:00`/`00:00`.

**Tests** (write first).
- `tests/unit/hours.test.ts`, with the real weekly hours, closed dates and special hours: 2026-12-31 16:00 → closing-soon
  17:00; 15:59 → open until 17:00; 17:00 → closed, opens Saturday (6) 09:00; 2026-12-30 21:30 → opens tomorrow 09:00;
  2027-01-01 12:00 → closed, opens tomorrow; 2027-01-02 10:00 → open until 22:00; 2027-12-31 is a normal Friday.
  `upcomingSpecialHours`: 2026-12-23 none; 12-24 one; 12-30 both; 2027-01-01 one; 01-02 none.
- Unit tests for the date formatter in both languages, and for the JSON-LD with a pinned clock (2026-12-30) with no
  duplicate January 1.
- `tests/e2e/pages.spec.ts`, using the clock pattern of the January 1 test: on `/es/visit/` at 2026-12-31 12:00 New York
  the badge (home hero) says it closes at 5:00 p.m. and the notice lists both dates; at 2027-01-02 12:00 the notice is absent.

**Docs, same commit.** `02-business-facts.md` (Holidays row), Q4 in `10-decisions-open.md`, `08-seo-analytics.md`
(JSON-LD line) and `docs/handoff.md` (new Done entry; say it is on branch `new-year-hours`).

**Acceptance.** Every step of `npm run ci` exits 0.

## Task 2 (branch `new-year-hours-2`, after Task 1 is live)

Owner, 2026-12-30: on December 31 happy hour runs until 4:00 p.m. (start assumed 12:00 p.m., as on any Thursday).
The review of Task 1 also found that the footer, on every page, still shows only the regular hours.

- `SpecialHours` gets `happyHour?: { from: string; to: string }`; the 2026-12-31 entry gets
  `{ from: "12:00", to: "16:00" }`. Validate it in `schemas.ts` (`hhmm`, optional).
- Notice: an entry with `happyHour` adds a second line inside its `<li>`, message `hours.specialHappyHour`:
  es "Happy hour: {from} – {to}", en "Happy hour: {from} – {to}".
- Footer: render the same notice above the regular hours, on every page, in the footer's dark colours (cream text on
  a transparent background with a cream border; contrast at least 4.5:1). `SpecialHoursLive` takes a `tone` prop
  (`"light"` default, `"dark"`) and the label object is built once and shared by `HoursTable` and `Footer`.
  Use `data-testid="special-hours-footer"` there so the existing `special-hours` locators stay unique.
- Tests first: the schema and data; e2e at 2026-12-31 12:00 New York: `/es/visit/` shows the 4:00 p.m. happy hour and
  `/es/menu/` shows the footer notice with both dates; at 2027-01-02 12:00 neither appears.
- Docs in the same commit: `02-business-facts.md`, `docs/handoff.md`.
- Acceptance: every step of `npm run ci` exits 0.
