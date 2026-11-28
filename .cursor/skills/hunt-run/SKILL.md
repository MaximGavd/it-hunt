---
name: hunt-run
description: Start, inspect or resume the unattended hunt-run loop (scripts/hunt/run.py): status, dry run, execute, or the autonomous redesign. Use when the user says hunt-run, run the backlog, or run the redesign.
disable-model-invocation: false
metadata:
  author: it-hunt
  source: plan in the redesign canvas, "Agentic flow" page
---

## What this is

`hunt-run` is a driver, not an agent. `scripts/hunt/run.py` works through the slices in `hunt/queue.md`
one phase at a time. Each phase runs in a **fresh** `claude -p` session, so no history builds up and
nothing carries over except files (`hunt/progress.md`, `tasks.md`, `regression.md`).

That is why this skill only starts and explains the driver. It must not run the loop inside this
conversation: a long session pays for its whole history and drifts. No agent starts another agent;
the driver sequences them.

## Your job

1. Run `python3 scripts/hunt/run.py status` and show the user the queue.
2. Run `python3 scripts/hunt/run.py run` (a dry run) and show what it would do, including any
   `PREFLIGHT:` lines. Dry runs change nothing.
3. If preflight is clean and the user says go, run it with `--execute`. Otherwise tell the user exactly
   what to fix.

Never use `--execute` without an explicit go from the user in this conversation.

## Preflight, and what the user must do

The driver refuses to execute unless all of these hold. Report each failing one:

- a `hunt/YYYY-MM-DD` branch exists. Create it with `git switch -c hunt/$(date +%F)` once the working
  tree is clean. **Do not do this for the user**: committing or parking their changes is their decision.
- the user's own checkout is NOT on the run branch. A real run uses a separate git worktree
  (`<repo>-hunt`), and git allows a branch in only one place. Tell the user to `git switch` away.
- `hunt/baseline.lock` exists and matches. A human runs `python3 scripts/hunt/run.py lock` after
  reviewing `scripts/hunt/` and `hunt/checks.json`, then commits it

## Redesign

`python3 scripts/hunt/run.py redesign` runs stages 2 to 4 (read the design, propose rules, build the
backlog with hunt-add), then the same loop on `hunt/redesign/queue.md`. It refuses to start until
`docs/design-reference/` holds the exported board images (stage 0, the user's one manual step).

## Stops

Phase cap (`--max-phases`, default 3), time cap (`--max-hours`, default 4), two RED phases in a row, or
nothing runnable left. A rate-limit error saves state and exits 75; re-running the same command resumes,
because the first unticked box is the position. Everything ends with `hunt/summary.md`.

## Never

Push, merge into `dev` or `main`, edit the protected files (see `.claude/hooks/hunt_guard.py`), or
weaken a check. The driver commits on `hunt/*` branches only. Merging into `dev` is the user's, through
a pull request.
