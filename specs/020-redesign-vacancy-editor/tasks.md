# Tasks: redesign Post a vacancy

## Phase 1: Form
**Goal**: restyled, same contract.
- [X] T001 [tier: single] Rebuild The role and Salary sections with the shared inputs and the two `SegmentedControl`s.
- [X] T002 [tier: single] Replace the comma-separated fields with `ChipInput` for skills, technologies and languages, submitting the same arrays.
- [X] T003 [tier: single] Keep the description as a textarea in the new card, and keep showing the original text for translated vacancies.

## Phase 2: Preview and matching check
**Goal**: the right column.
- [X] T004 [tier: single] Build the live preview card from the form values.
- [X] T005 [tier: single] Build the Matching check (DEFERRED to specs/024-redesign-fidelity, phase "Vacancy editor".) with its three deterministic rules and run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`.

## Phase 3: Needs a person
**Goal**: parts the board shows but the product has not defined.
- [X] T006 [tier: direct] DROPPED: the description is stored and shown as plain text, so there is no toolbar. (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)
- [X] T007 [tier: direct] DROPPED: no AI-drafted description; it needs the provider, data rules and budget (D1, D5, D6), which stay open. (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)
