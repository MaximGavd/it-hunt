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
- 2026-11-26 09:27  GREEN 008 Phase 1: Header and footer
- 2026-11-26 09:30  GREEN 008 Phase 2: Sidebar and popup
- 2026-11-26 09:30  BLOCKED 008 Phase 3: Checks (branch hunt/008-p3 kept)
- 2026-11-26 09:33  GREEN 009 Phase 1: Explainer
- 2026-11-26 09:38  GREEN 009 Phase 2: Candidate-facing props
- 2026-11-26 09:41  GREEN 009 Phase 3: HR side and checks
- 2026-11-26 09:43  GREEN 010 Phase 1: Static sections
- 2026-11-26 09:45  GREEN 010 Phase 2: Ranked cards
- 2026-11-26 09:46  BLOCKED 010 Phase 3: Checks (branch hunt/010-p3 kept)
- 2026-11-26 09:47  GREEN 011 Phase 1: Backend sort
- 2026-11-26 10:22  GREEN 011 Phase 2: Search and filters
- 2026-11-26 10:26  GREEN 011 Phase 3: Results
- 2026-11-26 10:27  BLOCKED 011 Phase 4: Checks (branch hunt/011-p4 kept)
- 2026-11-26 10:30  GREEN 012 Phase 1: Header and body
- 2026-11-26 10:35  GREEN 012 Phase 2: Side column
- 2026-11-26 10:37  PARTIAL 012 Phase 3: Similar jobs: verified work merged, the rest needs a human
- 2026-11-26 10:37  SKIP specs/012-redesign-vacancy: Phase 4 has a needs-human task
- 2026-11-26 10:41  PARTIAL 013 Phase 1: Layout and form: verified work merged, the rest needs a human
- 2026-11-26 10:42  GREEN 014 Phase 1: Form and panel
- 2026-11-26 10:43  BLOCKED 014 Phase 1: Form and panel (branch hunt/014-p1 kept)
- 2026-11-26 10:43  SKIP specs/014-redesign-register: Phase 2 has a needs-human task
- 2026-11-26 10:45  GREEN 015 Phase 1: Data
- 2026-11-26 10:50  GREEN 015 Phase 2: Candidate view
- 2026-11-26 10:50  BLOCKED 015 Phase 3: Checks (branch hunt/015-p3 kept)
- 2026-11-26 10:50  SKIP specs/015-redesign-dashboard: Phase 4 has a needs-human task
- 2026-11-26 10:56  PARTIAL 016 Phase 1: Form: verified work merged, the rest needs a human
- 2026-11-26 10:56  BLOCKED 016 Phase 2: Checks (branch hunt/016-p2 kept)
- 2026-11-26 10:56  SKIP specs/016-redesign-profile: Phase 3 has a needs-human task
- 2026-11-26 11:00  GREEN 017 Phase 1: Cards and filter
- 2026-11-26 11:03  GREEN 017 Phase 2: Messages and empty state
- 2026-11-26 11:04  BLOCKED 017 Phase 2: Messages and empty state (branch hunt/017-p2 kept)
- 2026-11-26 11:09  GREEN 018 Phase 1: Layout and sections
- 2026-11-26 11:09  BLOCKED 018 Phase 2: Checks (branch hunt/018-p2 kept)
- 2026-11-26 11:11  GREEN 019 Phase 1: Summary data
- 2026-11-26 11:14  GREEN 019 Phase 2: Page
- 2026-11-26 11:17  GREEN 020 Phase 1: Form
- 2026-11-26 11:21  PARTIAL 020 Phase 2: Preview and matching check: verified work merged, the rest needs a human
- 2026-11-26 11:21  SKIP specs/020-redesign-vacancy-editor: Phase 3 has a needs-human task
- 2026-11-26 11:24  GREEN 021 Phase 1: Header, analytics and filters
- 2026-11-26 11:29  PARTIAL 021 Phase 2: List and detail: verified work merged, the rest needs a human
- 2026-11-26 11:33  PARTIAL 022 Phase 1: Form and timeline: verified work merged, the rest needs a human
- 2026-11-26 11:33  SKIP specs/022-redesign-company: Phase 2 has a needs-human task
- 2026-11-26 11:37  PARTIAL 023 Phase 1: List, editor and preview: verified work merged, the rest needs a human
- 2026-11-26 11:37  VERIFIED BY HAND: nine check-only tasks ticked (008 T006, 010 T005, 011 T007, 014 T002, 015 T005, 017 T004, 018 T005, 022 T003, 023 T003). Agents could not run the design lint (approval prompt); the driver's check pass is green on the branch.
- 2026-11-26 15:32  APPROVED the parked redesign decisions (hunt/decisions.md, Approved decisions); budget raised to 40 KB; phases unparked
