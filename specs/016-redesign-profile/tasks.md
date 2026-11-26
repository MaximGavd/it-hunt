# Tasks: redesign My profile

## Phase 1: Form
**Goal**: restyled, same contract.
- [ ] T001 [tier: single] Rebuild the About you and Experience and preferences sections with the shared inputs, `SegmentedControl` for work type and the number input for years.
- [ ] T002 [tier: single] Replace the comma-separated fields with `ChipInput` for skills, technologies and languages, submitting the same arrays.
- [ ] T003 [tier: single] Rebuild the salary fields with the currency prefix, the portfolio and resume sections, the save row and the "How your match is scored" column.

## Phase 2: Checks
**Goal**: nothing regressed.
- [ ] T004 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`; profile feature tests must still pass.

## Phase 3: Needs a person
**Goal**: parts the board shows but the product has not defined.
- [ ] T005 [needs-human] Profile strength meter: decide the formula (which fields, which weights) and where it is shown, then it feeds the sidebar card in slice 008.
- [ ] T006 [needs-human] Skill suggestions ("often required in jobs you match"): decide the source (vacancy statistics or a model) and the privacy rules.
