# Tasks: redesign Company profile

## Phase 1: Form and timeline
**Goal**: the page without the upload.
- [X] T001 [tier: single] Rebuild the Identity and Contact sections with the shared inputs.
- [X] T002 [tier: single] Build the verification timeline from `verification_status` and `verified_at`, and the live public preview.
- [X] T003 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`.

## Phase 2: Logo upload
**Goal**: the part the board shows but the product has not defined.
- [ ] T004 [tier: single] Logo upload: public disk, png, jpg or webp, at most 2 MB, only the HR user who owns the company can replace it; validate type and size on the server, with a feature test for a wrong type, an oversize file and a different user. (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)

## Phase 3: Board wording
**Goal**: restore the board wording now that the translation budget is raised.
- [ ] T005 [tier: single] Use the board wording: Identity, Contact for candidates, Public preview, Verification, Reviewed by an administrator, then run the full checks. (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)
