# Tasks: redesign My profile

## Phase 1: Form
**Goal**: restyled, same contract.
- [X] T001 [tier: single] Rebuild the About you and Experience and preferences sections with the shared inputs, `SegmentedControl` for work type and the number input for years.
- [X] T002 [tier: single] Replace the comma-separated fields with `ChipInput` for skills, technologies and languages, submitting the same arrays.
- [X] T003 [tier: single] Rebuild the salary fields with the currency prefix, the portfolio and resume sections, the save row and the "How your match is scored" column. DECISION: the resume is dropped from this page; the section is Portfolio (GitHub, LinkedIn, portfolio URLs) only. (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)

## Phase 2: Checks
**Goal**: nothing regressed.
- [ ] T004 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`; profile feature tests must still pass.

## Phase 3: Profile strength and suggestions
**Goal**: parts the board shows but the product has not defined.
- [X] T005 [tier: single] Profile strength meter: percent of these six fields filled, equal weight (headline, location, skills, years of experience, a salary figure, a portfolio or GitHub or LinkedIn URL). Compute it in one small server-side class with unit tests, show it on the profile page and in the sidebar card from slice 008. (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)
- [X] T006 [tier: single] Skill suggestions: the most common required skills across published vacancies, excluding skills already on the profile, at most 8, no model and no personal data, with a feature test. Shown as chips the candidate can add. (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)

## Phase 4: Board wording
**Goal**: restore the board wording now that the translation budget is raised.
- [ ] T007 [tier: single] Use the board section titles (About you, Experience and preferences, Skills stack and languages) and the 'How your match is scored' text with the four factor descriptions, then run the full checks. (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)
