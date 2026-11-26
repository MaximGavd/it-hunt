# Tasks: redesign AI pipeline

## Phase 1: Header, analytics and filters
**Goal**: the top of the page.
- [X] T001 [tier: single] Rebuild the header, the analytics tiles and the funnel from `analytics.funnel` with `StatTile`.
- [X] T002 [tier: single] Rebuild the category filter chips with counts from `meta.grouped`, keeping the existing query params.

## Phase 2: List and detail
**Goal**: the master-detail layout.
- [X] T003 [tier: single] Build the applicant list rows with ring or `kw` badge, stage chip and guest mark, and the selection state.
- [ ] T004 [tier: single] Build the detail panel: score block with the reason, `FactorBars`, resume and cover note. DECISION: no resume link in the detail panel (no HR download route; candidate files stay private). (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)
- [X] T005 [tier: single] Wire the four action buttons to the existing action endpoint and rebuild the notes section; no endpoint changes.
- [ ] T006 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`; `PipelineTest` and `StageActionTest` must still pass.
