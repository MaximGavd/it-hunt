---
name: spec-implement
description: Implement one phase of an existing IT-Hunt spec, then verify it with independent implementer and tester subagents. Use for requests such as `/spec-implement 003`.
disable-model-invocation: false
metadata:
  author: it-hunt
  source: companion to spec-add
---

## User Input

Treat the first token supplied after `/spec-implement` as the spec folder number. Treat the
remaining text as optional guidance you **MUST** consider — a phase to prefer, a constraint, or a
known gotcha.

---

## What this skill does — and does not

This skill **implements one phase** of an existing spec, then **independently verifies it**.

**It never writes the spec.** `spec.md`, `plan.md`, `research.md`, `data-model.md` and `contracts/`
are the contract this skill executes against. If the spec is wrong, stop and say so — do not edit it
to match what you built. Creating or amending a spec is the `spec-add` skill's job.

**It never runs git.** No branch, commit, stash, checkout, reset, or worktree — not in this skill, not
in either subagent. The user commits.

**It never runs unattended past a checkpoint.** One invocation does one phase and stops.

**It never grades its own work.** The implementer and the tester are separate subagents with separate
dispatches, and the tester cannot modify application code.

---

## Outline

### 1. Resolve the spec folder

The argument may be `003`, `003-php-deprecation-cleanup`, or `specs/003-php-deprecation-cleanup`.
Resolve it by globbing `specs/<NNN>-*`:

```bash
ls -1d specs/${NNN}-* 2>/dev/null
```

- No match → stop and tell the user which spec folders do exist. Never create one.
- More than one match → stop and ask which.
- Match, but no `tasks.md` inside → stop. A spec without tasks is not implementable; name
  `spec-add` as the skill that produces one.

### 2. Read the ground truth

Read the whole folder before dispatching anything. You are about to brief a subagent, and a bad brief
is the most expensive mistake available here:

1. `tasks.md` — every phase, its tasks, and its checkbox states.
2. `spec.md` — the `FR-`/`NFR-`/`SC-` definitions.
3. `plan.md` — `## Technical Context`, `**Structure Decision**`, the `### Source Code` tree, and the
   Constitution Check.
4. `research.md` — the `**Decision**` lines that bind the implementer's choices.
5. `quickstart.md` — the Verify steps, so you know what the tester will actually run.
6. `contracts/*.md`, `data-model.md`, and `regression.md` if present.
7. The constitution — `git show HEAD:.specify/memory/constitution.md`, falling back to
   `.cursor/skills/spec-add/references/constitution.md`. Never restore `.specify/`.

### 3. Select the phase

The target phase is **the first phase in `tasks.md` containing an unticked `- [ ]` box**, read top to
bottom. Phases are already ordered by dependency, so this is the resumable position: re-running
`/spec-implement 003` after a completed phase simply advances to the next one.

- Every box already ticked → report the spec complete, list the phases, and stop.
- A partially ticked phase → that is the target; the implementer completes only its remaining tasks.
- The user's guidance named a different phase → honour it, but say plainly if it runs ahead of an
  incomplete dependency.

**Phase 2 is blocking.** `tasks.md` carries the line
`**⚠️ No user story work begins until this phase is complete.**` — never target a story phase while
Phase 2 has an unticked box, even if asked, without flagging it first.

Announce before dispatching: the folder, the phase heading, the task ids you are about to run, and
the `SC-` ids that phase is responsible for. Then proceed — the stop is *after* the phase, not before.

### 3b. Resolve phase adjunct skills

Read `.cursor/skills/spec-phase-adjuncts/SKILL.md`. Classify the target phase using its table: the
phase's tasks, its **Goal**, the `plan.md` `### Source Code` paths those tasks will touch, and the
cited SC/NFR text.

Produce zero or more adjunct skills. Announce them in the pre-dispatch summary with the user — skill
names and what they apply to, or "none". An empty list is valid and usual for a backend-only phase.

### 4. Dispatch the implementer

Launch the project custom agent `spec-implementer` and wait for it to finish before continuing,
because the next step depends on its result (Cursor: a foreground subagent; Claude: the Agent tool
with `subagent_type: spec-implementer`).

The dispatch prompt MUST carry, explicitly, because the subagent starts with none of your context:

- The absolute spec folder path.
- The exact phase heading, verbatim.
- The task ids in scope, and that no other task may be touched.
- The `**Goal**`, `**Independent Test**` and `**Checkpoint**` lines for that phase.
- The full text of every `FR-`/`NFR-`/`SC-` id those tasks cite — do not make it go hunting.
- The binding `**Decision**` lines from `research.md` and `**Structure Decision**` from `plan.md`.
- Any guidance the user passed in the invocation.
- The reminder that it ticks `- [X]` only for tasks actually complete, and runs no git.
- The **Adjunct skills** block from spec-phase-adjuncts (paths + applies-to + precedence reminder),
  omitted entirely when the list is empty.
- If this is a remediation round: may add diagnosing-bugs per spec-phase-adjuncts rules.

Subagents cannot ask the user. If the implementer returns **Open decisions**, put them to the user in
one batch and stop. Do not choose for the user, and do not dispatch the tester on a phase that still
has an open decision.

### 5. Scope-check the implementer

Before the tester sees anything, run `git status --short` and compare against the files the
implementer reported. A path it changed but did not report, or a change outside `plan.md`'s
`### Source Code` tree and the phase's task descriptions, is a finding — surface it to the user rather
than passing it silently to the tester. Never `git checkout` to undo it; report and let the user
decide.

### 6. Dispatch the tester

Launch a fresh project custom agent `spec-tester` and wait for its result (Cursor: a foreground
subagent; Claude: the Agent tool with `subagent_type: spec-tester`). The dispatch MUST carry:

- The absolute spec folder path and the phase just implemented.
- The `SC-` ids that phase is responsible for, with their **full text from `spec.md`**.
- The quickstart Verify step numbers covering those ids.
- The files the implementer changed.
- The reminder that its only writable path is the folder's `regression.md`, and that it fixes nothing.

Then scope-check the tester the same way: `git status --short` must show no change from it outside
`regression.md`. A tester that edited application code invalidates its own verdict — discard the
verdict, report it, and stop.

### 7. Bounce back on failure — at most once

If the tester returns `RED`, hand its findings back to a **fresh** `spec-implementer` dispatch: the
failing `SC-` ids, the expected-versus-observed for each, and the tester's evidence transcript. Then
re-run the tester on the same ids.

**Cap: one remediation round.** After the failed round, stop and report to the user — what
passed, what still fails, the evidence, and what you would try next. Do not start a second round, and
never resolve a persistent failure by narrowing the criterion.

`BLOCKED` is not `FAIL`. A criterion the local environment genuinely cannot reach — a missing driver,
provider, or credential — does not consume a remediation round. Report it as blocked, name the exact
missing precondition, and carry on with the rest.

### 8. Reconcile `tasks.md`

If an `SC-` id is still failing after the cap, un-tick the tasks whose trailing citation names it, so
`tasks.md` does not claim work that does not hold. Note each un-tick in the report. Checkbox state is
the only thing in that file you may change.

### 9. Report and stop

Emit the **Completion Report** below, then **stop**. Do not roll into the next phase, and do not offer
to — the user re-invokes `/spec-implement <NNN>` when ready.

---

## Hunt mode

When the invocation starts with `HUNT MODE` it comes from `scripts/hunt/run.py` and nobody can answer.
Then: never ask the user; put **Open decisions** in the report instead of waiting; run no git (the
driver commits); and end the final message with exactly one line,
`HUNT_RESULT: GREEN | RED | OPEN_DECISION | BLOCKED`. Everything else in this skill still applies,
including the scope check and the cap of one remediation round.

---

## Completion Report

1. **Spec & phase** — folder path, phase heading, and its `**Checkpoint**` line.
2. **Tasks** — ticked this run, and any left unticked with the concrete blocker.
3. **Files changed** — every path, grouped by the task that drove it.
4. **Verdicts** — one line per `SC-` id: `PASS` / `FAIL` / `BLOCKED`, with the evidence for each.
5. **Rounds used** — 0 or 1, and what the remediation changed.
6. **regression.md** — findings written or states moved to `Resolved`.
7. **Approach & deviations** — the open choices the implementer made, and anything it could not do as
   `research.md` specified. State "none" when there are none. Name which adjunct skills were loaded
   this run, or "none". List any open decisions the implementer returned, each still unanswered.
8. **Next** — the next phase heading and its task count, or "spec complete". State plainly that
   nothing was committed.

Report failures honestly. A red phase reported red is a working skill; a red phase reported green is
the failure mode this whole design exists to prevent.

---

## Done When

- [ ] The spec folder was resolved unambiguously, and its `tasks.md` was read before any dispatch.
- [ ] Exactly one phase was targeted — the first with an unticked box, or the one the user named.
- [ ] The implementer ran as a `spec-implementer` subagent with a self-contained brief.
- [ ] The tester ran as a separate `spec-tester` subagent and modified no application code.
- [ ] Every `SC-` id for the phase carries a `PASS`, `FAIL`, or `BLOCKED` verdict backed by evidence.
- [ ] Remediation stopped at one round; no criterion was weakened to obtain a pass.
- [ ] `tasks.md` checkbox state matches what actually holds.
- [ ] No git command was run, no `vendor/` file touched, and no spec artifact edited but `tasks.md`.
- [ ] The Completion Report was delivered and the run stopped at the checkpoint.
