# hunt

Working files for the unattended loop. Plan: the "Agentic flow" page of the redesign canvas.

| File | Who writes it | Purpose |
|---|---|---|
| `queue.md` | you, or `hunt-add` | ordered list of slices (spec folders) |
| `checks.json` | you (protected) | independent checks run after every phase; ratchets for known failures |
| `baseline.lock` | you, via `run.py lock` (protected) | hashes of the protected baseline; a phase fails if they change |
| `state.json` | the driver | blocked and skipped slices, history, test-count baseline |
| `progress.md` | the driver | append-only log; the handoff between fresh sessions |
| `decisions.md` | the driver and you | open items that need a human |
| `summary.md` | the driver | written at the end of every run |
| `redesign/` | stage prompts, then `hunt-add` output | the autonomous redesign |

Commands: `python3 scripts/hunt/run.py status | lock | check | run | redesign`. Without `--execute`
a run is a dry run: it prints what it would do and changes nothing.

First-time setup, in order:

1. Commit or park your current changes, then `git switch -c hunt/$(date +%F) dev`.
2. Review `scripts/hunt/` and `hunt/checks.json`, run `python3 scripts/hunt/run.py lock`, then commit
   everything including `hunt/baseline.lock`. A run refuses to start on a dirty tree.
3. `python3 scripts/hunt/run.py run` (dry run), then add `--execute` when the plan looks right.
4. For the redesign: export the canvas boards into `docs/design-reference/` first.
