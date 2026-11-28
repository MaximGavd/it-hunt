# hunt queue

Order matters: `run.py run` takes the first slice that still has a runnable phase. A slice is a
`specs/NNN-slug/` folder with a `tasks.md`. Inside a slice the first phase with an unticked box is
the next one, exactly as `/spec-implement` picks it.

Options per line: `tier=full|single|direct` (default full). A task can override with `[tier: x]`
and can be flagged `[needs-human]`, which parks its whole slice until a person clears it.

Pilot, as the plan says: the two small, well-defined specs first.

- specs/005-automatic-language-translation tier=full
- specs/003-php-deprecation-cleanup tier=full

The redesign, in build order: foundations, shared components, shell, the backend slice, then one slice
per page. Written by hunt-add on 2026-11-26. Tier is per slice; a task can override it.

- specs/006-redesign-foundations tier=direct
- specs/007-redesign-components tier=single
- specs/008-redesign-shell tier=single
- specs/009-redesign-match-backend tier=full
- specs/010-redesign-home tier=single
- specs/011-redesign-jobs tier=single
- specs/012-redesign-vacancy tier=single
- specs/013-redesign-login tier=single
- specs/014-redesign-register tier=single
- specs/015-redesign-dashboard tier=single
- specs/016-redesign-profile tier=single
- specs/017-redesign-applications tier=single
- specs/018-redesign-account tier=single
- specs/019-redesign-employer-vacancies tier=single
- specs/020-redesign-vacancy-editor tier=single
- specs/021-redesign-pipeline tier=single
- specs/022-redesign-company tier=single
- specs/023-redesign-templates tier=single
- specs/024-redesign-fidelity tier=single
- specs/025-multi-work-type tier=full
- specs/026-register-role-choice tier=full
- specs/027-design-restore tier=single

The unpaid pilot, requested 2026-11-27. Paid sourcing, billing and payment are out of scope.

- specs/028-pilot-job-search tier=full
- specs/029-pilot-profile-privacy tier=full
- specs/030-pilot-introductions tier=full
- specs/031-pilot-interviews tier=full
