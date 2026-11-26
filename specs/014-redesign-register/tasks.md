# Tasks: redesign Create account

## Phase 1: Form and panel
**Goal**: the page without the role choice.
- [X] T001 [tier: single] Restyle `register.tsx` on the split layout, with side-by-side password fields, labelled inputs and the cta button.
- [X] T002 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`; `Auth/` feature tests must still pass.

## Phase 2: Needs a person
**Goal**: the part the board shows but the product has not defined.
- [ ] T003 [needs-human] Role choice ("Looking for a job" or "Hiring"): decide how an employer account is created (role, company, verification, who approves) before the control is built.
