# Tasks: pilot applications and interviews

## Phase 1: Scheduling decisions
**Goal**: define interview and rescheduling behavior before implementation.
- [ ] T001 [tier: full] [needs-human] Confirm scheduling ownership, timezone and notification rules, reschedule acceptance and cancellation semantics, and outcome retention; exclude all payment behavior (AC-2–AC-5).

## Phase 2: Application timeline
**Goal**: show truthful next actions for existing and invited applications.
- [ ] T002 [tier: full] [needs-human] After 030 and T001, extend the existing application history with source, next step, responsible party and response date where known, without duplicating applications or exposing other users' data; add feature tests (AC-1, AC-3, AC-5).

## Phase 3: Interviews
**Goal**: support a single current interview and reschedule requests.
- [ ] T003 [tier: full] [needs-human] After T001 and T002, implement authorized interview scheduling, reschedule requests and outcomes using idempotent events, with timezone, concurrency and notification tests; do not add fees or payment records (AC-2–AC-5).
- [ ] T004 [tier: single] [needs-human] After T003, update C4 and HR4 states, verify accessibility and compare to the boards at 1440 px; document any unavailable visual reference (AC-1–AC-5).
