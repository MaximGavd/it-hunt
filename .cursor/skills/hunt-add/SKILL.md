---
name: hunt-add
description: Plan a backlog for the unattended hunt-run loop. Turns a prompt (or the redesign boards) into lean spec slices, page cards and a queue. Use when the user asks to plan many features or the redesign for an autonomous run, or when hunt-run stage 4 calls it.
disable-model-invocation: false
metadata:
  author: it-hunt
  source: successor to spec-add; plan in the redesign canvas, "Agentic flow" page
---

## What this skill does, and does not

`hunt-add` plans. Like `spec-add` it writes planning files only. It never implements, never runs git,
and leaves every box unticked (`- [ ]`).

It differs from `spec-add` in what it produces: not one feature in seven files, but a **backlog** the
`hunt-run` driver can work through without asking anyone: lean slices, tiers, dependencies, and the
items that need a human, marked so the driver skips them instead of guessing.

Run it interactively and you may ask (use `AskUserQuestion`, at most four questions, once). Run it
inside a hunt session and you must not: decide, or queue the question in `hunt/decisions.md`.

## Read first

1. `.cursor/skills/spec-add/references/conventions.md` §1 and §2: folder numbering and slugs. Follow
   them exactly; never reuse a number. `specs/_archive/` does not count toward numbering.
2. The constitution: `git show HEAD:.specify/memory/constitution.md`, falling back to
   `.cursor/skills/spec-add/references/constitution.md`. Never restore `.specify/`.
3. The code the request touches: `routes/`, `app/`, `resources/js/pages/`, existing `specs/*/`.
4. `hunt/decisions.md` and `docs/design-system/design-rules*.md` when the request is UI work.

## Slice, don't over-document

A **slice** is one user-visible flow with one contract. Pages share backend, so never one spec per page
by reflex. Decide the form per slice:

| Slice kind | Gets | Tier |
|---|---|---|
| Direct work: a restyle, copy, a bug under about 3 files | tasks only, in the parent slice | `direct` |
| Page or shared component | a **page card** (below) and tasks | `direct` or `single` |
| Backend contract: data model, permissions, AI behaviour, money, personal data | a lean `spec.md`, plus `data-model.md` or `contracts/` only if a real contract needs them | `full` |

Write a full spec only when the work has two or more of: a new table or migration, a permission or
security rule, AI behaviour that must fall back and be labelled, money or personal data, an API several
screens depend on. Otherwise it is a page card or a task.

## Files per slice

`specs/<NNN>-<slug>/spec.md`: lean, 60 to 100 lines. Goal, 3 to 5 acceptance criteria (`AC-1`...),
and any decision worth recording. No numbered FR/NFR/SC ids unless a real contract needs them.

`specs/<NNN>-<slug>/tasks.md`: the format the driver and `/spec-implement` already parse:

    ## Phase 1: Short title
    **Goal**: one line
    - [ ] T001 [tier: single] [needs-human] Description (AC-2)

- Phases run top to bottom; the first phase with an unticked box is next. A foundational phase comes
  first and blocks the rest, as in every spec.
- `[tier: direct|single|full]`: how much process the task gets. Default is the slice's tier.
- `[needs-human]`: the task waits on something only a person can supply. The driver parks the whole slice.
  Use it for exactly four things: a conflict with an explicit requirement you cannot settle, missing
  access (a key, a production database), product behaviour the references do not define, and anything
  touching real data, money or privacy. **Nothing else.** Ordinary design choices are yours to make.

## Page card (UI slices)

A short contract, 20 to 30 lines, as a section of the slice's `spec.md`:

    PAGE        name (path to the page file)
    BOARDS      the canvas boards or reference images it must match
    STATES      list, detail, empty, error, loading, filtered, AI scored, keyword scored ...
    COMPONENTS  shared components it uses
    KEEP        behaviour that must not change
    ACCEPT      numbered, testable; one is always "visual score above the threshold at 1440 px"
    NEEDS       parts that wait on another slice; the page is PARTIAL until they land

A page with a NEEDS line is never reported done. The driver's summary lists it as partial.

## The queue

Write or extend the queue file given to you (default `hunt/queue.md`), one line per slice, in build
order, foundations first, then shared components, then pages, then backend slices:

    - specs/007-foundations tier=direct

Put open questions in `hunt/decisions.md` (copy the shape already there), and name the tasks each one blocks.

## Self-check before you stop

- Every box is `- [ ]`; every slice has a `tasks.md` the parser can read.
- No task is `[needs-human]` for a reason outside the four above.
- The queue order respects dependencies; no page precedes a component it uses.
- Nothing outside `specs/`, `hunt/` and `docs/design-system/design-rules-provisional.md` was written.

Report the slices created, the tier of each, and every item queued for a human.
