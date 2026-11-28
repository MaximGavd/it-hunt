---
name: hunt-issue
description: Investigate a reported IT-Hunt issue in the running application, check intended behavior, and record reproducible bugs. Use when the user invokes /hunt-issue or asks to verify and log a suspected application bug.
metadata:
  author: it-hunt
---

## Purpose

Investigate the user's described issue and, when practical, other bugs encountered along the same
flow. Do not fix bugs or turn this into a general application audit. Local `dev` is the source of
truth: only record confirmed bugs in its repository-root `Issue.md`.

## Workflow

1. Inspect local `dev`, relevant worktrees and their status. Identify the reported behavior, page,
   user role, and reproduction steps; ask for missing details when they cannot reasonably be inferred.
   Read `Issue.md` from committed `dev` if present. If `dev` is missing, or an uncommitted issue file
   could conflict with the report, stop and ask how to reconcile it; never overwrite user work.
2. Before calling something a bug, inspect relevant specs, design rules, routes, implementation,
   and existing tests as needed to understand intended behavior and whether the capability already
   exists elsewhere. Cite the relevant evidence. Existing implementation alone is not proof that
   behavior is intended. If requirements conflict or intent is unclear, ask the user or report the
   case as uncertain; do not invent an expectation.
3. Open the application in an available browser and navigate the described flow. Use an existing
   local app only after establishing that both server and frontend assets serve the committed `dev`
   version; otherwise use a safe `dev` environment or explain the blocker. For
   Claude, use `playwright-cli` if available, following the project's browser conventions. In Codex
   use an available browser tool or `playwright-cli`. Do not claim browser verification if no browser
   was available. Never access production or external accounts without explicit authorization.
4. Reproduce the reported behavior and compare actual and expected results. Investigate additional
   apparent bugs encountered during the flow when safe and practical; independently verify each and
   check whether it is intended. Screenshots, visible messages, URLs, and relevant browser errors
   are useful evidence. Distinguish actual observations from code-based inferences.
5. Append confirmed, non-duplicate bugs to `Issue.md` on `dev`, creating it if necessary. Preserve existing
   content and conventions. For an existing matching issue, add new evidence rather than duplicating
   it. Include title, status, environment and role, location, numbered reproduction steps, expected
   and actual behavior, evidence, and the source of the expected behavior. Do not include secrets,
   personal data, or unsupported claims. Do not record intentional behavior or uncertain, blocked,
   or unreproduced reports as confirmed bugs. Commit only the verified report changes to local `dev`
   when git permissions allow, the dev worktree was clean before editing, and only the intended report
   changes are staged. If `dev` moves during investigation or the target has unrelated changes,
   stop and report the blocker instead of mixing in unrelated changes.
6. Summarize the outcome for the original report and each additional finding: confirmed, intended,
   not reproduced, uncertain, or blocked. Cite `Issue.md` entries and explain missing prerequisites
   or evidence. A failed setup or absent browser is blocked, not proof an issue does not exist.

## Safety and scope

- Do not modify application code, configuration, tests, existing data, or dependency files. The
  only persistent project file this workflow may change is `Issue.md`.
- Avoid destructive actions, sending messages, real payments, and changes to real user data. Use
  existing safe test accounts and data; ask before any action with external or irreversible effects.
- Do not run migrations, seeders, dependency installation, or commands that modify project data
  without explicit permission. Only perform git operations needed to record the report on local
  `dev` when permitted; never push, reset, force, or discard changes.
- Stop when access, credentials, setup, or an authoritative product decision is required; explain
  what is needed. Do not create fake evidence or silently expand the investigation.
