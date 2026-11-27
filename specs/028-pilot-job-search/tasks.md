# Tasks: pilot job search and vacancy terms

## Phase 1: Search equivalence
**Goal**: equivalent frontend spellings behave identically without broadening Java to JavaScript.
- [X] T001 [tier: full] Add deterministic token-aware search normalization and ranking for the C2 equivalence examples, preserve filters and existing semantic fallback, and add regression tests for equivalent ordering and Java versus JavaScript (AC-1, AC-5).

## Phase 2: Vacancy terms
**Goal**: store and display truthful pilot vacancy terms without paid sourcing.
- [X] T002 [tier: full] Add reversible vacancy term storage and validation for salary period and gross/net basis, office days, Moldova eligibility, team and interview languages and hiring stages; preserve old vacancies as unknown rather than inventing values (AC-2, AC-3).
- [X] T003 [tier: full] Extend the vacancy editor and public details, reuse existing currency conversion and disclose original amounts and unknown or unavailable comparisons; add feature and UI tests (AC-2, AC-3, AC-5).

## Phase 3: Candidate match detail
**Goal**: explain known matches and unknown conditions from actual saved data.
- [X] T004 [tier: full] Show matched conditions separately from clarification-needed terms for signed-in candidates without exposing private data to guests; test unknown, mismatched and unauthenticated cases (AC-4, AC-5).

## Phase 4: Guarded partial-word search
**Goal**: restore useful partial-word search without conflating Java and JavaScript.
- [ ] T006 [tier: full] Implement the user's approved guarded partial-word search, preserving the old behavior where safe, and verify `develop`/`developer`, `front`/`frontend`, `type`/`typescript`, exact-before-partial ordering, equivalent frontend spellings, Java/JavaScript in both directions, filters and pagination with regression tests (AC-1, AC-5, AC-6). Do not expand unrelated synonyms.

## Phase 5: Review
**Goal**: verify the pilot search experience against C2.
- [ ] T005 [tier: single] Exercise search, editor and vacancy details at desktop and mobile sizes, check accessibility and compare the C2 board at 1440 px; document any unavailable board reference rather than claiming a visual pass (AC-1–AC-5).
