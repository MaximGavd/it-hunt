# Tasks: redesign Account settings

## Phase 1: Layout and sections
**Goal**: the settings pages.
- [ ] T001 [tier: single] Rebuild `layouts/settings/layout.tsx` with the header and the three tab links, active tab by route.
- [ ] T002 [tier: single] Restyle the profile information and password cards (title and help left, form right).
- [ ] T003 [tier: single] Add the Language and currency card using the shared `settings` state and `POST /settings/popup`.
- [ ] T004 [tier: single] Restyle the danger card and the delete confirmation dialog.

## Phase 2: Checks
**Goal**: nothing regressed.
- [ ] T005 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`; `Settings/` feature tests must still pass.
