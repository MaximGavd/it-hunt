# Tasks: a candidate can prefer several work types

## Phase 1: Data and contract
**Goal**: the profile stores a set of work types, tested first.
**Independent Test**: `php artisan test --filter=CandidateProfileContract` and `--filter=CandidateWorkTypesMigration` pass.
**Checkpoint**: `PUT /profile` and the profile prop use `work_types`; the migration backfills.
- [X] T001 [tier: full] Write the failing tests: `CandidateProfileContractTest` (SC-901, SC-902) and the new `CandidateWorkTypesMigrationTest` (SC-903).
- [X] T002 [tier: full] Add the migration (JSON `work_types`, backfill from `work_type`, reversible), the model cast, the `ProfileController` validation and the profile prop (FR-901 to FR-903). Keep the old column.
- [X] T003 [tier: full] Update `DemoDataSeeder` and any factory so a seeded profile has two work types.

## Phase 2: Readers
**Goal**: everything that read the single value reads the set.
**Independent Test**: `php artisan test --filter=ProfileStrength` and `--filter=MatchProps` pass.
**Checkpoint**: strength and "Matching on" use `work_types`.
- [X] T004 [tier: full] `ProfileStrengthTest` then the strength logic, in PHP and in `resources/js/lib/profile-board.ts` (FR-904, SC-904). (Decision 2026-11-27: option A, the PHP percent keeps its six fields; the checklist row counts `work_types`; SC-904 is covered by the TypeScript checklist.)
- [X] T005 [tier: full] `SearchController` "Matching on" carries `work_types`, and the Jobs aside prints them comma-joined; update `MatchPropsTest` (FR-905, SC-905).

## Phase 3: Profile control
**Goal**: the board's multi-toggle.
**Independent Test**: browser check in `quickstart.md` step 6.
**Checkpoint**: three independent toggle buttons on `/profile`.
- [X] T006 [tier: single] Replace the `SegmentedControl` for work type in `resources/js/pages/candidate/profile.tsx` with three toggle buttons per FR-907, copying the exact classes and sizes from `docs/design-reference/boards/Profile.dc.html`; submit `work_types`; use existing translation keys (FR-907, SC-906).

## Phase 4: Checks
**Goal**: nothing regressed.
- [X] T007 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test` and `composer test`; fix anything the slice introduced.
