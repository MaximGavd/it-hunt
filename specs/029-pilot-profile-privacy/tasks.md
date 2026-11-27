# Tasks: pilot profile visibility and privacy

## Phase 1: Privacy and preference contract
**Goal**: agree the data and authorization rules before candidate discovery.
- [ ] T001 [tier: full] [needs-human] Review and approve the personal-data contract, including anonymous-profile re-identification risk, exclusion effects on existing applications, retention and deletion, pause duration and restart behavior; preserve explicit opt-in default off (AC-1, AC-2, AC-4, AC-5).

## Phase 2: Preference controls
**Goal**: persist consent, exclusions and clear candidate preferences.
- [ ] T002 [tier: full] [needs-human] After T001 approval, implement reversible data changes and candidate-owned server-side controls, off by default for existing and new profiles; prevent excluded or paused discovery and invitation creation, with authorization and race tests (AC-1–AC-3, AC-5).
- [ ] T003 [tier: full] [needs-human] After T001 approval, implement C1 preference controls and an anonymous profile preview backed by the same field allowlist as employer discovery; test privacy and accessibility (AC-3–AC-5).
