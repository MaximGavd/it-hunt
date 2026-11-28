# Tasks: free discovery and introductions

## Phase 1: Privacy and invitation design
**Goal**: approve a safe introduction contract before exposing profiles.
- [ ] T001 [tier: full] [needs-human] After 029, obtain human approval of free discovery and invitation privacy, terms versioning, access revocation, retention, anti-abuse and the exact candidate-selected disclosure fields; no billing or paid sourcing (AC-1–AC-5).

## Phase 2: Anonymous discovery
**Goal**: search eligible profiles from a vacancy without disclosing identity.
- [ ] T002 [tier: full] [needs-human] After T001 and 029 complete, implement vacancy-scoped eligible search with explicit server allowlists and opt-in, pause, company exclusion and essential-condition enforcement; test direct access and race cases (AC-1, AC-5).

## Phase 3: Invitation lifecycle
**Goal**: candidates and HR can exchange and respond to consented invitations.
- [ ] T003 [tier: full] [needs-human] After T001 and T002, implement idempotent invitations, questions, optional decline reason, selected consent disclosure, changed-term reconfirmation and single introduction to the existing pipeline, with authorization and concurrency tests (AC-2–AC-5).
- [ ] T004 [tier: full] [needs-human] After T003, implement C3, HR2 and HR3 accessible UI states, verify no identifying data appears before consent, and compare boards at 1440 px (AC-1–AC-5).
