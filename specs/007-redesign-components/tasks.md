# Tasks: redesign shared components

## Phase 1: Match helpers
**Goal**: the pure logic, tested.
- [X] T001 [tier: single] Add `categoryForScore`, `categoryColor` and `factorColor` to `resources/js/lib/labels.ts` with cases in `resources/js/lib/labels.test.ts` (test first).
- [X] T002 [tier: single] Build `MatchRing` and `MatchBadge` in `resources/js/components/`, including the `kw` variant.
- [X] T003 [tier: single] Build `FactorBars`.

## Phase 2: Inputs
**Goal**: the two custom controls.
- [X] T004 [tier: single] Build `ChipInput` (Enter and comma add, backspace removes, labelled remove buttons, no native controls).
- [X] T005 [tier: single] Build `SegmentedControl` (radiogroup, roving tabindex, arrow keys).

## Phase 3: Layout pieces
**Goal**: the remaining shared parts.
- [ ] T006 [tier: single] Build `StepTrack` with the rejected variant.
- [ ] T007 [tier: single] Build `StatTile`.
- [ ] T008 [tier: single] Build `ScopeBackdrop` and `BracketFrame`.
- [ ] T009 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test` and the design lint; fix anything the slice introduced.
