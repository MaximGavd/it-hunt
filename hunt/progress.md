# hunt progress

Append-only log written by `scripts/hunt/run.py`, one line per event. A fresh session reads this
first: it says what was done, what was skipped, and what the last phase learned.

- 2026-11-26 01:15  OPEN_DECISION 005 Phase 3: User Story 1 — Interface switches language instantly (Priority: P1) (branch hunt/005-p3 kept)
- 2026-11-26 01:16  OPEN_DECISION 003 Phase 3: User Story 1 — machine clients receive a parseable body (Priority: P1) (branch hunt/003-p3 kept)
    reasons: and run `php artisan i18n:fill --locale=ro,ru`. Then check the `lang/` diff and confirm `i18n:check` is green. I didn't write to `hunt/decisions.md` because the driver manages it. The blocker is recorded in this report.  Nothing was changed or committed. T033–T037 stay ticked.  HUNT_RESULT: BLOCKED
- 2026-11-26 01:21  BLOCKED 005 Phase 5: User Story 3 — Signed-in areas follow the language (Priority: P2) (branch hunt/005-p5 kept)
- 2026-11-26 01:24  OPEN_DECISION 003 Phase 4: User Story 2 — clean page with every deprecation still on record (Priority: P1) (branch hunt/003-p4 kept)
- 2026-11-26 01:26  GREEN 003 Phase 5: User Story 3 — every finding is on record (Priority: P2)
    reasons: on.md` and `tasks.md` modified. One stray untracked `.playwright-cli/` directory was left by the tester; I did not delete it.  **Next:** this is the last phase in `tasks.md`, but the spec is not complete: T007, T009–T012, T020, T021 and T023 are unticked. Nothing was committed.  HUNT_RESULT: BLOCKED
- 2026-11-26 01:36  BLOCKED 003 Phase 6: Polish & Cross-Cutting (branch hunt/003-p6 kept)
- 2026-11-26 01:56  BLOCKED 005 Phase 6: User Story 4 — Emails arrive in the recipient's language (Priority: P3) (branch hunt/005-p6 kept)
- 2026-11-26 01:56  OPEN_DECISION 005 Phase 7: Polish & Cross-Cutting (branch hunt/005-p7 kept)
- 2026-11-26 02:00  MERGED BY HAND hunt/003-p4 (spec 003 Phase 4: T009-T011 done, T012 still waits on D10); phase 4 stays parked
- 2026-11-26 09:14  GREEN 006 Phase 1: Tokens and utilities
- 2026-11-26 09:16  GREEN 006 Phase 2: Button label size (merged by hand: the driver could not switch branches because the main checkout had the run branch checked out)
- 2026-11-26 09:16  SKIP specs/006-redesign-foundations: Phase 3 has a needs-human task
- 2026-11-26 09:18  GREEN 007 Phase 1: Match helpers
- 2026-11-26 09:20  GREEN 007 Phase 2: Inputs
- 2026-11-26 09:22  GREEN 007 Phase 3: Layout pieces
