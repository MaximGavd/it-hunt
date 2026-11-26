# Tasks: redesign Vacancy

## Phase 1: Header and body
**Goal**: the left column.
- [ ] T001 [tier: single] Rebuild the header card and the description, requirements and company sections with the shared formatter for tags and `VacancySalary`.
- [ ] T002 [tier: single] Render required skills with a have-or-lack mark for candidates, from `match.matched` and `match.missing`, with visible text, not colour alone.

## Phase 2: Side column
**Goal**: the match panel and both apply states.
- [ ] T003 [tier: single] Candidate panel: `MatchRing`, category, `FactorBars` with the reason notes, Apply now; keep the existing apply behaviour.
- [ ] T004 [tier: single] Guest panel: restyle the apply form (labels, custom file drop, no native controls) and add the "How well do you match?" prompt linking to sign-up.
- [ ] T005 [tier: single] Keep the already-applied, closed and employer states, restyled.

## Phase 3: Similar jobs
**Goal**: the row at the bottom.
- [ ] T006 [tier: single] Add `similar` (up to 3) to `VacancyController@show` with a feature test, and render the three cards.
- [ ] T007 [tier: single] Add the breadcrumb and run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`.

## Phase 4: Needs a person
**Goal**: what the boards show but the product has not defined.
- [ ] T008 [needs-human] Benefits cards: there is no field for them. Decide whether to add one (a migration and an editor field) or drop the section.
- [ ] T009 [needs-human] Save and share buttons: decide what they do (saved jobs list, copy link, share sheet) before they are built.
