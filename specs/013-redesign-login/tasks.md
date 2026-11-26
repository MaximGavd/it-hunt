# Tasks: redesign Log in

## Phase 1: Layout and form
**Goal**: the whole page.
- [X] T001 [tier: single] Rebuild `auth-split-layout.tsx` with the form column and the brand panel (scope backdrop, sample match card, tagline); hide the panel on small screens.
- [X] T002 [tier: single] Restyle `login.tsx`: labelled fields, the show/hide password button, the custom "Remember me" checkbox, the cta button, the links.
- [ ] T003 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`; `Auth/` feature tests must still pass.

## Phase 2: Board wording
**Goal**: restore the board wording now that the translation budget is raised.
- [X] T004 [tier: single] Replace the interim password toggle label with `t('Show password')` and `t('Hide password')`, and run the full checks. (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)
