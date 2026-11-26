# Tasks: redesign Dashboard

## Phase 1: Data
**Goal**: the controller and its props.
- [ ] T001 [tier: single] Replace the closure with `DashboardController` (same route name and middleware) passing `topMatches` (from `TopMatches`), `applicationCounts` by stage and `updates` (latest two notifications) for candidates; keep the hub props for other roles; add a feature test for each role.

## Phase 2: Candidate view
**Goal**: the page.
- [ ] T002 [tier: single] Build the greeting and the "Top matches today" list with `MatchRing`, plus the no-profile card.
- [ ] T003 [tier: single] Build "My applications" with the stacked stage bar and counts, and "Updates".
- [ ] T004 [tier: single] Restyle the "Where do you want to go?" cards and the employer and HR hub.

## Phase 3: Checks
**Goal**: nothing regressed.
- [ ] T005 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`; `DashboardTest` must still pass.

## Phase 4: Needs a person
**Goal**: parts the board shows but the product has not defined.
- [ ] T006 [needs-human] Notifications bell in the top bar: decide what it lists, how read state works and where it links before it is built.
