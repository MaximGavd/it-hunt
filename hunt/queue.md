# hunt queue

Order matters: `run.py run` takes the first slice that still has a runnable phase. A slice is a
`specs/NNN-slug/` folder with a `tasks.md`. Inside a slice the first phase with an unticked box is
the next one, exactly as `/spec-implement` picks it.

Options per line: `tier=full|single|direct` (default full). A task can override with `[tier: x]`
and can be flagged `[needs-human]`, which parks its whole slice until a person clears it.

Pilot, as the plan says: the two small, well-defined specs first.

- specs/005-automatic-language-translation tier=full
- specs/003-php-deprecation-cleanup tier=full
