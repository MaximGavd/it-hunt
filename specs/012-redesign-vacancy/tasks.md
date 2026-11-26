# Tasks: redesign Vacancy

## Phase 1: Header and body
**Goal**: the left column.
- [X] T001 [tier: single] Rebuild the header card and the description, requirements and company sections with the shared formatter for tags and `VacancySalary`.
- [X] T002 [tier: single] Render required skills with a have-or-lack mark for candidates, from `match.matched` and `match.missing`, with visible text, not colour alone.

## Phase 2: Side column
**Goal**: the match panel and both apply states.
- [X] T003 [tier: single] Candidate panel: `MatchRing`, category, `FactorBars` with the reason notes, Apply now; keep the existing apply behaviour.
- [X] T004 [tier: single] Guest panel: restyle the apply form (labels, custom file drop, no native controls) and add the "How well do you match?" prompt linking to sign-up.
- [X] T005 [tier: single] Keep the already-applied, closed and employer states, restyled.

## Phase 3: Similar jobs
**Goal**: the row at the bottom.
- [X] T006 [tier: single] Add `similar` (up to 3) to `VacancyController@show` with a feature test, and render the three cards.
- [ ] T007 [tier: single] Add the breadcrumb and run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`.

## Phase 4: Share button
**Goal**: what the boards show but the product has not defined.
- [X] T008 [tier: direct] DROPPED: no benefits cards; no field, no migration, the section is not built. (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)
- [X] T009 [tier: single] Share button only: it copies the vacancy page URL and shows a short confirmation; use existing translation keys where possible. The Save button is NOT built (no saved-jobs list exists). (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)
