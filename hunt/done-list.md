# hunt done-list

Written by `scripts/hunt/run.py` after every phase and at every stop. Agents never edit it. Read this first when you take over.

## Take over

- **Updated:** 2026-11-28 01:40
- **State:** stopped: nothing runnable is left (every remaining phase is done or parked)
- **Run branch:** `hunt/2026-11-26`, in the worktree `/Users/maximgavdzinschi/Desktop/it-hunt/it-hunt-hunt`
- **Next phase:** nothing runnable is left
- **Resume:** from the main checkout, `python3 scripts/hunt/run.py run --execute --max-phases 200 --max-hours 24`. A phase that was cut off by the usage limit restarts from scratch.
- **Inspect first:** `python3 scripts/hunt/run.py status`, then `hunt/progress.md`, `hunt/decisions.md`, `hunt/state.json`. What is missing and where a person must decide: `hunt/pending.md`.

Rules for whoever continues (a person, another Claude session, or another model):

- The driver owns git: one commit per GREEN phase on `hunt/NNN-pX` merged into the run branch. Do not push. Merging into `dev` is a human decision, through a pull request.
- Do not edit the protected files: `docs/design-system/design-rules.md`, `design-rules-decisions.md`, `scripts/hunt/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, the test, lint and type configuration, `package.json` and `composer.json`. Do not weaken a test or a check.
- Do not edit the worktree while a run is going: the edit would land in the running phase's commit.
- The user's own checkout must not have the run branch checked out, or the driver cannot switch branches.
- Anything only a person can decide goes in `hunt/decisions.md`; that phase is parked, not guessed.

## Progress by slice

| slice | ticked | parked phases |
|---|---|---|
| specs/005-automatic-language-translation | 42/48 | 3, 5, 6, 7 |
| specs/003-php-deprecation-cleanup | 14/23 | 3, 4, 6 |
| specs/006-redesign-foundations | 7/8 | 3 |
| specs/007-redesign-components | 9/9 |  |
| specs/008-redesign-shell | 6/6 |  |
| specs/009-redesign-match-backend | 9/9 |  |
| specs/010-redesign-home | 5/5 |  |
| specs/011-redesign-jobs | 7/7 |  |
| specs/012-redesign-vacancy | 9/9 | 3 |
| specs/013-redesign-login | 4/4 | 1 |
| specs/014-redesign-register | 3/3 |  |
| specs/015-redesign-dashboard | 6/6 |  |
| specs/016-redesign-profile | 7/7 | 2 |
| specs/017-redesign-applications | 4/4 |  |
| specs/018-redesign-account | 5/5 |  |
| specs/019-redesign-employer-vacancies | 4/4 |  |
| specs/020-redesign-vacancy-editor | 7/7 | 2 |
| specs/021-redesign-pipeline | 6/6 | 2 |
| specs/022-redesign-company | 5/5 |  |
| specs/023-redesign-templates | 4/4 |  |
| specs/024-redesign-fidelity | 17/17 |  |
| specs/025-multi-work-type | 7/7 | 2 |
| specs/026-register-role-choice | 5/5 | 2 |
| specs/027-design-restore | 5/5 |  |
| specs/028-pilot-job-search | 5/6 | 1, 2, 4, 5 |
| specs/029-pilot-profile-privacy | 1/3 | 1, 2 |
| specs/030-pilot-introductions | 0/4 | 1, 2, 3 |
| specs/031-pilot-interviews | 0/4 | 1, 2, 3 |

## Waiting for a human (27 parked phases)

Details and options are in `hunt/decisions.md`.

- 003-php-deprecation-cleanup, phase 3: open decision at 003 Phase 3: User Story 1 — machine clients receive a parseable body (Priority: P1)
- 003-php-deprecation-cleanup, phase 4: open decision at 003 Phase 4: User Story 2 — clean page with every deprecation still on record (Priority: P1)
- 003-php-deprecation-cleanup, phase 6: blocker at 003 Phase 6
- 005-automatic-language-translation, phase 3: open decision at 005 Phase 3: User Story 1 — Interface switches language instantly (Priority: P1)
- 005-automatic-language-translation, phase 5: blocker at 005 Phase 5
- 005-automatic-language-translation, phase 6: blocker at 005 Phase 6: User Story 4 — Emails arrive in the recipient's language (Priority: P3)
- 005-automatic-language-translation, phase 7: decision at 005 Phase 7: Polish & Cross-Cutting
- 006-redesign-foundations, phase 3: Phase 3 has a needs-human task
- 012-redesign-vacancy, phase 3: blocker at 012 Phase 3: Similar jobs
- 013-redesign-login, phase 1: blocker at 013 Phase 1: Layout and form
- 016-redesign-profile, phase 2: blocker at 016 Phase 2: Checks
- 020-redesign-vacancy-editor, phase 2: blocker at 020 Phase 2: Preview and matching check
- 021-redesign-pipeline, phase 2: blocker at 021 Phase 2: List and detail
- 025-multi-work-type, phase 2: partial: decision at 025 Phase 2: Readers
- 026-register-role-choice, phase 2: decision at 026 Phase 2: Page
- 028-pilot-job-search, phase 1: partial: decision at 028 Phase 1: Search equivalence
- 028-pilot-job-search, phase 2: partial: blocker at 028 Phase 2: Vacancy terms
- 028-pilot-job-search, phase 4: partial: blocker at 028 Phase 4: Guarded partial-word search
- 028-pilot-job-search, phase 5: blocker at 028 Phase 5: Review
- 029-pilot-profile-privacy, phase 1: Phase 1 has a needs-human task
- 029-pilot-profile-privacy, phase 2: Phase 2 has a needs-human task
- 030-pilot-introductions, phase 1: Phase 1 has a needs-human task
- 030-pilot-introductions, phase 2: Phase 2 has a needs-human task
- 030-pilot-introductions, phase 3: Phase 3 has a needs-human task
- 031-pilot-interviews, phase 1: Phase 1 has a needs-human task
- 031-pilot-interviews, phase 2: Phase 2 has a needs-human task
- 031-pilot-interviews, phase 3: Phase 3 has a needs-human task

## Log (oldest first)

- 2026-11-26 21:38 | 024-redesign-fidelity phase 9: Profile | GREEN | ticked T009 | commit 347b742
- 2026-11-26 21:42 | 024-redesign-fidelity phase 10: Applications | GREEN | ticked T010 | commit d3f8325
- 2026-11-26 21:46 | 024-redesign-fidelity phase 11: Account | GREEN | ticked T011 | commit b054e1f
- 2026-11-26 21:50 | 024-redesign-fidelity phase 12: Employer vacancies | GREEN | ticked T012 | commit 36b60d5
- 2026-11-26 21:55 | 024-redesign-fidelity phase 13: Vacancy editor | GREEN | ticked T013 | commit def505c
- 2026-11-26 22:00 | 024-redesign-fidelity phase 14: Pipeline | GREEN | ticked T014 | commit 30baad5
- 2026-11-26 22:03 | 024-redesign-fidelity phase 15: Company | GREEN | ticked T015 | commit d328963
- 2026-11-26 22:06 | 024-redesign-fidelity phase 16: Templates | GREEN | ticked T016 | commit 1e852f1
- 2026-11-26 22:07 | 024-redesign-fidelity phase 17: Checks | GREEN | ticked T017 | commit 1aab8e1
- 2026-11-27 00:12 | 025-multi-work-type phase 1: Data and contract | GREEN | ticked T001, T002, T003 | commit 5b72fe9
- 2026-11-27 00:15 | 025-multi-work-type phase 2: Readers | PARTIAL | ticked T005 | commit 2c28342 | note: partial: decision at 025 Phase 2: Readers
- 2026-11-27 00:17 | 025-multi-work-type phase 3: Profile control | GREEN | ticked T006 | commit 229982f
- 2026-11-27 00:18 | 025-multi-work-type phase 4: Checks | GREEN | ticked T007 | commit 8c6e93c
- 2026-11-27 00:19 | 026-register-role-choice phase 1: Backend | LIMIT
- 2026-11-27 02:14 | 026-register-role-choice phase 1: Backend | GREEN | ticked T001, T002 | commit 61ceae6
- 2026-11-27 02:17 | 026-register-role-choice phase 2: Page | OPEN_DECISION | note: decision at 026 Phase 2: Page
- 2026-11-27 02:18 | 026-register-role-choice phase 3: Checks | GREEN | ticked T005 | commit 5cae3f7
- 2026-11-27 02:21 | 027-design-restore phase 1: Home | GREEN | ticked T001, T002 | commit 277d497
- 2026-11-27 02:24 | 027-design-restore phase 2: Dashboard | GREEN | ticked T003 | commit 3d8da76
- 2026-11-27 08:02 | 027-design-restore phase 4: Checks | GREEN | ticked T005 | commit 5a06d2a
- 2026-11-27 23:18 | 028-pilot-job-search phase 1: Search equivalence | PARTIAL | ticked T001 | commit 04077fc | note: partial: decision at 028 Phase 1: Search equivalence
- 2026-11-27 23:26 | 028-pilot-job-search phase 2: Vacancy terms | PARTIAL | ticked T002, T003 | commit 8f63a76 | note: partial: blocker at 028 Phase 2: Vacancy terms
- 2026-11-27 23:33 | 028-pilot-job-search phase 3: Candidate match detail | GREEN | ticked T004 | commit 909d112
- 2026-11-27 23:36 | 028-pilot-job-search phase 4: Guarded partial-word search | LIMIT
- 2026-11-27 23:38 | 028-pilot-job-search phase 4: Guarded partial-word search | LIMIT
- 2026-11-27 23:47 | 028-pilot-job-search phase 4: Guarded partial-word search | LIMIT
- 2026-11-28 00:32 | 028-pilot-job-search phase 4: Guarded partial-word search | PARTIAL | ticked T006 | commit c2b463b | note: partial: blocker at 028 Phase 4: Guarded partial-word search
- 2026-11-28 00:35 | 028-pilot-job-search phase 5: Review | BLOCKED | note: blocker at 028 Phase 5: Review
