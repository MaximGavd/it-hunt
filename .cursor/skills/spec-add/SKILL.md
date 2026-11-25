---
name: spec-add
description: Add a planning-only IT-Hunt feature folder under specs/ using the repository's established spec conventions. Use when the user asks to specify or plan a new feature before implementation.
disable-model-invocation: false
metadata:
  author: it-hunt
  source: specs/001-it-hunt-mvp and specs/002-vacancy-page
---


## User Input

Treat all text supplied after `/spec-add` as the feature request. You **MUST** consider it before
proceeding.

---

## What this skill does — and does not

This skill **adds a new spec**. It produces planning documents only.

**It never implements.** Do not create or modify a migration, model, controller, route, React
component, stylesheet, config file, or test. Do not run `php artisan make:*`, `npm`, or any build.
Do not touch a single file outside the new `specs/<NNN>-<slug>/` directory. Implementation is a
separate skill's job; if the user asks you to start building mid-run, decline in one sentence, finish
the spec, and name the implement skill as the next step.

**It never runs git.** No branch, no commit, no stash, no `git checkout`. The `**Feature Branch**`
field inside `spec.md` names the *folder*, not a real branch — see `references/conventions.md` §2.

**It never leaves a checkbox ticked.** Every task in `tasks.md` is written `- [ ]`.

---

## Outline

Work through these steps in order. Steps 1–3 write **nothing** to disk.

### 1. Read the ground truth first

Do not start drafting from the user's description alone. Read, in this order:

1. `references/conventions.md` — the cross-cutting conventions (folder naming, ID allocation,
   terminology, typography, cross-file invariants, hard prohibitions). Read this fully; it is short.
2. The canonical existing spec, `specs/002-vacancy-page/` — at minimum its `spec.md` and `plan.md`.
   This repo's conventions are defined by example, and 002 is the authority where it differs from 001.
3. The constitution — try `git show HEAD:.specify/memory/constitution.md` first (the `.specify/`
   directory is deleted from the working tree but intact in git history). If that fails, fall back to
   the embedded copy at `references/constitution.md`. You need its seven principles and its numeric
   gates for `plan.md`'s mandatory Constitution Check table. Never restore `.specify/`.
4. Whatever the feature actually touches: the relevant routes in `routes/`, models in `app/Models/`,
   migrations in `database/migrations/`, and pages in `resources/js/pages/`. A spec that contradicts
   the code it extends is worse than no spec.

Also scan `docs/` — it holds ad-hoc specs (`design-rules.md`, `header-footer-spec.md`,
`footer-selectors-spec.md`) that deliberately bypassed `specs/`. If they constrain this feature, cite
them; if the request looks like more of that kind of work, say so at the gate in step 4.

### 2. Derive the folder name

Compute the next number:

```bash
ls -1 specs 2>/dev/null | grep -E '^[0-9]{3,}-' | grep -Ev '^[0-9]{8}-[0-9]{6}-' \
  | sed -E 's/^([0-9]+).*/\1/' | sort -n | tail -1
```

`NNN` is that maximum plus one, zero-padded to three digits (force base 10 — `010` is ten, not
octal). Derive the slug per `references/conventions.md` §1. If the user gave an explicit name or
number, honour it. **If the target directory already exists, stop and ask** — never overwrite.

The requirement ID block follows from the number: `block = (NNN - 1) * 100`. Folder `003` therefore
owns `FR-2xx`, `NFR-2xx`, `SC-2xx`. Never guess it; derive it.

Get today's date for the `**Created**` and `### Session` fields with `date +%F`.

### 3. Ask the user about anything unclear — GATE 1

**This is the most important step in the skill.** A spec built on a guess is worse than a spec that
took one extra round-trip.

Ask whenever the request leaves a genuine fork that would change the deliverable — an actor whose
permissions are undefined, a rule with no stated threshold, a flow whose failure case is unspecified,
an entity whose ownership or lifetime is ambiguous, a feature that overlaps an existing spec without
saying which wins. See **Clarification Protocol** below for the format.

Do **not** ask about anything you can answer by reading the repo, and do not ask for decisions the
conventions already settle (ID blocks, file layout, terminology, typography). Fold genuinely
low-impact unknowns into `## Assumptions` with a stated default instead of spending a question on
them.

**Then stop and wait for the answer.** Do not write files, do not proceed to step 4, do not
"provisionally draft". If the user's reply resolves some questions and leaves others, ask the
remainder or park them — do not silently assume.

Every answer you receive becomes a `- Q: … → A: …` bullet under `## Clarifications` → `### Session
<date>` in `spec.md`, **in the order asked**. That order is load-bearing: `research.md` cites
decisions as "clarification 3" by ordinal.

### 4. Propose the write plan — GATE 2

Before creating anything — including the directory — show the user:

- the folder path, e.g. `specs/003-talent-alerts/`
- the ID block you allocated (`FR-2xx` / `NFR-2xx` / `SC-2xx`)
- the user stories with their priorities, as one line each
- the contract slice filenames you intend to create, and why those slices
- **the exact file list**, and for each optional file, why it is in or out

Default to the full set. Judge from the request whether the feature adds routes/endpoints or schema:
a UI-only change legitimately yields a `data-model.md` whose sections read "None." and a `contracts/`
with a single non-endpoint rules file — that is honest, and it keeps `plan.md`'s documentation tree
truthful. If the request looks too small for a spec folder at all (a `docs/`-style note would serve
better), say so here and let the user decide.

**Then stop and wait for approval.** Nothing is created on disk before the user says go.

### 5. Write the folder

Create `specs/<NNN>-<slug>/` and write the files in dependency order, because each depends on IDs
defined by the previous one:

| # | File | Template | Notes |
|---|------|----------|-------|
| 1 | `spec.md` | `references/templates/spec.md` | Defines every `FR-`/`NFR-`/`SC-` id. Nothing else may introduce one. |
| 2 | `source-brief.md` | — | **Only** when the request arrived as a stakeholder document. Paste it verbatim, or cite its in-repo path plus a digest. 002 has one; 001 does not. |
| 3 | `plan.md` | `references/templates/plan.md` | Constitution Check (7 rows) + the documentation tree, which lists *exactly* the files you emit, minus `spec.md`. |
| 4 | `research.md` | `references/templates/research.md` | One `**Decision**` and one `**Rejected**` per numbered section. |
| 5 | `data-model.md` | `references/templates/data-model.md` | Delta-shaped. Emitted even when nothing changes ("None."). |
| 6 | `contracts/<slice>.md` | `references/templates/contract.md` | One per capability slice. Never re-document an endpoint an earlier spec owns. |
| 7 | `quickstart.md` | `references/templates/quickstart.md` | Every `SC-` id must appear in at least one numbered Verify step. |
| 8 | `tasks.md` | `references/templates/tasks.md` | Phases ordered by priority. **Every box `- [ ]`.** |

Each template carries its own `AUTHORING RULES` block — read it before filling that template in, and
do not emit the rules block itself.

Write real content, not scaffolding. A requirement that says "System MUST handle errors
appropriately" is a defect; it must state the actor, the condition, and the observable outcome.

### 6. Self-check before reporting

Verify each of these against the files you just wrote, and fix what fails:

- [ ] `plan.md`'s Documentation tree lists exactly the emitted files **except `spec.md`**, which is
      never a tree row — its only reference is the header line's `[spec.md](./spec.md)`.
- [ ] Every `SC-` id defined in `spec.md` appears in at least one `quickstart.md` Verify step.
- [ ] Every `FR-` id is reachable from at least one task in `tasks.md` or one contract rule.
- [ ] No id is defined outside `spec.md`; ID bands are 10-wide, one per Functional Requirements domain.
- [ ] Every `tasks.md` checkbox is `- [ ]`; task ids are contiguous from `T001`.
- [ ] The last polish task cites the real quickstart step range (`steps 1–<n>`).
- [ ] `## Clarifications` bullets are in the order the questions were asked.
- [ ] No YAML frontmatter, no `[NEEDS CLARIFICATION]` marker, no H3 in any contract file.
- [ ] Exactly one markdown link in the whole folder: `plan.md`'s `[spec.md](./spec.md)`.
- [ ] The actor is "Talent" throughout; `candidate_profiles` / `candidate_profile_id` appear only as
      persistence names; `plan.md` carries the `**Canonical terminology**` pinning line.
- [ ] `git status --short` shows new files **only** under `specs/<NNN>-<slug>/`.

That last one is the real guard against scope creep. Run it.

### 7. Report

Emit the **Completion Report** described below.

---

## Clarification Protocol

Ask in **one batch**, before writing anything. Do not drip questions one at a time across turns.

Prefer the agent's structured question tool when it is available — it renders selectable options
(Cursor: its question tool; Claude: `AskUserQuestion`, at most four questions per call). Otherwise
write the questions in chat in this shape:

```markdown
## Question 1: <Topic>

**Context**: <quote the part of the request that is ambiguous>
**What we need to know**: <the specific fork>

| Option | Answer | Implications |
|--------|--------|--------------|
| A | <option> | <what it commits the spec to> |
| B | <option> | <…> |
| C | Custom | <describe your own> |

**Recommended**: <A/B/C> — <one line of why>
```

Rules:

- Every question must have a **recommendation**. Never present a bare menu.
- Every question must change the deliverable. If both answers produce the same spec, it is not a
  question — it is an assumption. Write it down as one.
- Group aggressively; cap at roughly six. If you have more, the low-impact tail belongs in
  `## Assumptions` with defaults stated.
- Never ask what the repo can tell you.
- Ask again mid-write if a genuine fork appears that you did not anticipate. Stopping to ask is
  always better than guessing.

---

## Conventions Reference

| File | Contents |
|------|----------|
| `references/conventions.md` | Folder naming, ID allocation, terminology, typography, cross-file invariants, prohibitions |
| `references/constitution.md` | Embedded fallback copy of the IT-Hunt constitution (7 principles + numeric gates) |
| `references/templates/*.md` | Per-artifact skeletons, each with its own `AUTHORING RULES` block |

The real specs remain the final authority. When a template and `specs/002-vacancy-page/` disagree,
002 wins — and say so in your report so the template gets fixed.

---

## Completion Report

Close the run with:

1. **Folder** — the path created.
2. **Files** — each file with its line count.
3. **IDs allocated** — the `FR-`/`NFR-`/`SC-` ranges actually used, and the `T` range.
4. **Questions asked** — each question with the answer received, and a note that they are recorded in
   `## Clarifications`.
5. **Parked** — anything left in `## Open Questions`, with the default assumed for each.
6. **Verification** — the result of the step 6 self-check, including the `git status` scope check.
7. **Next step** — name the implement skill, and state plainly that no application code was written.

Report failures honestly. If you could not satisfy an invariant, say which and why — do not paper
over it.

---

## Done When

- [ ] The user's clarifying answers were received **before** any file was written.
- [ ] The user approved the proposed file list **before** the directory was created.
- [ ] `specs/<NNN>-<slug>/` exists with every approved file, each holding real content.
- [ ] All ids follow the `(NNN-1)*100` block; ids are defined only in `spec.md`.
- [ ] Every `tasks.md` checkbox is `- [ ]`.
- [ ] The step 6 self-check passes, including `git status --short` showing changes only under the new
      spec folder.
- [ ] No application code, migration, test, or git operation was created or run.
- [ ] The Completion Report was delivered.
