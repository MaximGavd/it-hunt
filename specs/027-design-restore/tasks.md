# Tasks: restore visible design details

## Phase 1: Home
**Goal**: the Home cards and hero match `Main.dc.html`.
- [X] T001 [tier: single] Home hero: the headline reads "Finding the right company is easier than ever." (capital F) as on the board; keep the same translation keys working, and keep the eyebrow, search bar and chips as built.
- [X] T002 [tier: single] Home ranked cards: add the verified company line ("Verified company" with the check) and the employment-type tag (Full-time, Part-time, Contract) from the vacancy's existing `employment_type` and its company's verification, passed in the existing `featured` prop with a feature test. Guests still get no match ring.

## Phase 2: Dashboard
**Goal**: the notifications bell from `Dashboard.dc.html`, on existing data.
- [X] T003 [tier: single] Draw the bell button in the top bar exactly as on the board (40 px, 9 px radius, 1 px `#23232C` border). It links to `/applications` and shows the 7 px red dot only when the candidate has at least one employer message already available to the page; its aria-label states the count. No new endpoint, no read state.

## Phase 3: Review
**Goal**: record what still differs.
- [X] T004 [tier: single] Open Home, Dashboard, Register, Login and Profile in the browser with `playwright-cli`, compare with the matching board files, and append a dated list of remaining visible differences to `hunt/redesign/conflicts.md`. Fix any that need only CSS or copy.

## Phase 4: Checks
**Goal**: nothing regressed.
- [ ] T005 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test` and `composer test`; fix anything the slice introduced.
