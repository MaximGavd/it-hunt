# Tasks: redesign Vacancies

## Phase 1: Summary data
**Goal**: the numbers behind the tiles.
- [X] T001 [tier: single] Add `summary` (published, applications, new in 7 days, excellent matches, views) and per-vacancy `new_count` and `top_match` to the index props, with a feature test.

## Phase 2: Page
**Goal**: the list and tiles.
- [X] T002 [tier: single] Build the four `StatTile`s and the locked-publishing banner.
- [X] T003 [tier: single] Build the table-like list with status chips, counts, top match and the action buttons, keeping the routes unchanged.
- [X] T004 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`; `VacancyPublishTest` must still pass.
