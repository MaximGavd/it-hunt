# Tasks: choose Candidate or Employer when creating an account

## Phase 1: Backend
**Goal**: the role is chosen at registration, safely.
**Independent Test**: `php artisan test --filter=Registration` passes.
**Checkpoint**: the allow-list and per-role redirect work and are tested.
- [X] T001 [tier: full] Write the failing tests in `tests/Feature/Auth/RegistrationTest.php` for SC-1001, SC-1002, SC-1003 and the NFR-1001 pin.
- [X] T002 [tier: full] Implement `role` (allow-list `candidate|employer`, default `candidate`) and the per-role redirect in `RegisteredUserController` (FR-1001, FR-1002, FR-1003).

## Phase 2: Page
**Goal**: the board's "I am" control and second panel.
**Independent Test**: browser check in `quickstart.md` step 5.
**Checkpoint**: the control, both panels and the submitted role match the board.
- [X] T003 [tier: single] Build the "I am" control and send `role` in `resources/js/pages/auth/register.tsx`, copying sizes, colours and states from `docs/design-reference/boards/Register.dc.html` (FR-1004, FR-1006).
- [X] T004 [tier: single] Add the employer brand panel and switch the right panel with the choice in `auth-split-layout.tsx`; keep the panel `aria-hidden` and sample content (FR-1005).

## Phase 3: Checks
**Goal**: nothing regressed.
- [ ] T005 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test` and `composer test`; the `Auth/` tests must pass.
