# Tasks: redesign Job search

## Phase 1: Backend sort
**Goal**: the sort control has something to call.
- [X] T001 [tier: single] Add `sort=relevance|newest|salary` to `SemanticSearch` and `SearchController`; unknown values mean relevance; add a feature test for each value.

## Phase 2: Search and filters
**Goal**: the top of the page.
- [X] T002 [tier: single] Restyle the search bar (glass, "/" hint) and the filter row, adding the employment and salary-from filters; Reset clears all.
- [X] T003 [tier: single] Add the sort `SegmentedControl` wired to `sort`, preserving the other params.

## Phase 3: Results
**Goal**: cards and aside.
- [X] T004 [tier: single] Rebuild the result card with `MatchRing`, `MatchBadge`, reason line, tags through the shared formatter, `VacancySalary` with a spaced range.
- [X] T005 [tier: single] Add the "Matching on" aside for signed-in candidates with a profile, the profile-gap hint, and the keyword-match note when `meta.ai` is false.
- [X] T006 [tier: single] Restyle pagination and the empty state.

## Phase 4: Checks
**Goal**: nothing regressed.
- [X] T007 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`.
