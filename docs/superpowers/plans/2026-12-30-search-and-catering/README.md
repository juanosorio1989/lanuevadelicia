# Menu search in both languages, catering confirmation in view

Owner, 2026-12-30: yes to both. Branch `search-and-catering`. Main session: Opus 5.5.

| Task | What | Implementer | Reviewer | Why |
|------|------|-------------|----------|-----|
| 1 | Menu search matches dishes in Spanish and English on both pages | implementer-sonnet | reviewer-opus | Small and fully specified |
| 2 | The catering confirmation is in view and focused after sending | implementer-sonnet | reviewer-opus | Small and fully specified |

One commit per task, tests first; one review covers both. Every `ci` step on the final code; `lhci` and `check:ga` by the
main session before merging. `/es/` script budget: 174080 bytes, not raised.

## Task 1: search

Today "arepa" finds 0 dishes on `/en/menu/` (they are "corn cake") and "chicken" finds 0 on `/es/menu/`.

- **Rule.** Every word of the query must match, each one in either way:
  - in the page language, anywhere in the text (as today, so no current result is lost);
  - in the other language, only from the start of a word. Plain substring matching there adds noise: "tea" on the Spanish
    page would return 14 dishes because of "steak", and "ham" on the English page "champiñones".
- **Interfaces** (`src/lib/search.ts`): `searchText(item, locale)` keeps its meaning;
  `matchesSearch(normalizedText, query, otherText = "")` gets the other language's normalized text.
- **Files:** `MenuItemCard.tsx` and `MenuItemRow.tsx` also render `data-search-other`; `applyFilter` in `MenuToolbar.tsx`
  passes it. Dish names, order, counts text, analytics event and layout do not change.
- **Expected counts** (139 items): `/en/` "arepa" 8, "pollo" 5, "camaron" 5; `/es/` "chicken" 14, "shrimp" 5, "tea" 1 (the tea itself, "Té"; no steak).
  Accents and case are ignored in both languages; a mixed query ("arepa cheese") works.
- **Tests:** unit for the rule and the counts above; e2e on both pages, plus "no results" for a word in neither language.
  The helper in `tests/e2e/menu.spec.ts:238` follows the same rule.
- **Docs:** `2026-11-15-menu-search-design/README.md:44`, `04-menu.md` if it states the rule, handoff backlog.

## Task 2: catering confirmation

After a successful request the form is replaced by a short message at its top, while a phone is still scrolled to the
button: the visitor sees an empty area and the footer, and may send it again.

- **File:** `src/components/catering/CateringForm.tsx`. When `done` becomes true, focus the message (`tabIndex={-1}`,
  `preventScroll`) and scroll it to the middle of the screen, without animation, clear of the header and the bottom bar.
  Same text and `role="status"`; visible focus ring like the form's.
- Nothing else in the form changes: request, errors, Turnstile, analytics.
- **Tests:** e2e with the endpoint mocked as today, es and en, at 390x844, 320x640 and 1366x768: after sending, the message
  is fully in view between the bars and has the focus; on an error the page does not move and the form keeps its data.
- **Docs:** handoff backlog; the catering section of `03b-inner-pages.md` if it describes the success state.
