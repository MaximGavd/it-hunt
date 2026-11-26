# Tasks: redesign Home

## Phase 1: Static sections
**Goal**: the parts that need no data.
- [X] T001 [tier: single] Rebuild the hero in `app-home-content.tsx`: `ScopeBackdrop`, headline with the serif accent, glass search bar inside a `BracketFrame`, "Try" chips, the plain-language note.
- [X] T002 [tier: single] Build the three-step "how matching works" section, the employer section with the labelled sample pipeline, the "Browse by role" chips, and keep the Support us block.

## Phase 2: Ranked cards
**Goal**: real vacancies in the "ranked for you" row.
- [X] T003 [tier: single] Pass `featured` from `HomePageController`: `TopMatches` with `match` for a candidate with a profile, otherwise the three newest published vacancies with `match: null`; add a feature test for both cases.
- [X] T004 [tier: single] Render the three cards with `MatchRing`, `MatchBadge`, the reason line and the salary through `VacancySalary`; guests get the sign-up hint instead of a ring.

## Phase 3: Checks
**Goal**: nothing regressed.
- [X] T005 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`; new strings use `t()`, and the catalogue fill waits on D8.
