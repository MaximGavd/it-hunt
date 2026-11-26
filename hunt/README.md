# hunt

Working files for the unattended loop. Plan: the "Agentic flow" page of the redesign canvas.

| File | Who writes it | Purpose |
|---|---|---|
| `queue.md` | you, or `hunt-add` | ordered list of slices (spec folders) |
| `checks.json` | you (protected) | independent checks run after every phase; ratchets for known failures |
| `baseline.lock` | you, via `run.py lock` (protected) | hashes of the protected baseline; a phase fails if they change |
| `state.json` | the driver | blocked slices, parked phases, history, test-count baseline |
| `progress.md` | the driver | append-only log; the handoff between fresh sessions |
| `decisions.md` | the driver and you | open items that need a human |
| `summary.md` | the driver | written at the end of every run |
| `done-list.md` | the driver | hand-off file: state, next phase, progress per slice, one log line per phase. Read first when taking over |
| `pending.md` | the driver, plus a hand-written section | open decisions, `[needs-human]` tasks, parked phases, unfinished tasks, what is not specced |
| `redesign/` | stage prompts, then `hunt-add` output | the autonomous redesign |

Commands: `python3 scripts/hunt/run.py status | lock | check | run | redesign`. Without `--execute`
a run is a dry run: it prints what it would do and changes nothing.

First-time setup, in order:

1. Create the run branch and commit the tooling on it: `git switch -c hunt/$(date +%F)`.
2. Review `scripts/hunt/` and `hunt/checks.json`, run `python3 scripts/hunt/run.py lock`, then commit
   everything including `hunt/baseline.lock`.
3. Switch your own checkout OFF the run branch (`git switch <your branch>`). A real run works in its own
   git worktree, `<repo>-hunt` next to your checkout, so your checkout stays yours: nothing you edit
   there can be swept into a phase commit or reverted by a branch switch.
4. `python3 scripts/hunt/run.py run` (dry run), then add `--execute` when the plan looks right. The
   driver creates the worktree, gives it a copy of `vendor` and `.env` and links `node_modules` and
   `public/build`. `vendor` is copied, not linked, because PHP resolves symlinks and would load your
   checkout's classes.
5. For the redesign: export the canvas boards into `docs/design-reference/` and commit them first (the
   worktree only sees committed files).
