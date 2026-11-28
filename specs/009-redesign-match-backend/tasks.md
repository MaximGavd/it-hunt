# Tasks: redesign match explanations (backend)

## Phase 1: Explainer
**Goal**: the reason and the have-or-lack lists, tested first.
**Independent Test**: `php artisan test --filter=MatchExplainer` passes.
**Checkpoint**: `MatchResult` carries `reason`, `matched`, `missing` for the fallback matcher.
- [X] T001 [tier: full] Write `tests/Unit/MatchExplainerTest.php` for the React, TypeScript, GraphQL case and for determinism (SC-801, SC-802).
- [X] T002 [tier: full] Add `reason`, `matched`, `missing` to `MatchResult` and fill `matched` and `missing` in `FallbackMatcher` for both `score` and `scoreText` (FR-801).
- [X] T003 [tier: full] Build `MatchExplainer` (two strongest matches, weakest gap, structured `strong` and `gap` parts next to the sentence) (FR-802, SC-801, SC-802).

## Phase 2: Candidate-facing props
**Goal**: scores with reasons on the pages a candidate sees.
**Independent Test**: `php artisan test --filter=MatchProps` and `--filter=TopMatches` pass.
**Checkpoint**: `/jobs` and `/jobs/{slug}` return `match`; `TopMatches` works.
- [X] T004 [tier: full] Write `tests/Feature/MatchPropsTest.php` and `tests/Feature/TopMatchesTest.php` for SC-803, SC-804, SC-805, SC-807.
- [X] T005 [tier: full] Pass `match` from `SearchController` for at most the 20 results on the page, `null` unless the user is a candidate with a profile (FR-803, NFR-801, FR-807).
- [X] T006 [tier: full] Pass `match` from `VacancyController@show` the same way (FR-804, FR-807).
- [X] T007 [tier: full] Build `TopMatches` (3 results, 500 candidates, score then newest) (FR-805, SC-805).

## Phase 3: HR side and checks
**Goal**: the pipeline reads reasons; everything passes.
**Independent Test**: `composer test` passes.
**Checkpoint**: every pipeline applicant has a `reason` and no matcher runs there.
- [X] T008 [tier: full] Add `reason` to each applicant in `PipelineController`, built from stored `ai_factors` (FR-806, SC-806).
- [X] T009 [tier: full] Run `quickstart.md` Verify steps 1 to 7 and `composer test`.
