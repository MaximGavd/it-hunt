---
name: hunt-fix
description: Fix selected open Issue.md entries on separate branches based on local dev, verify each fix, and merge verified fixes into dev. Use when the user invokes /hunt-fix.
metadata:
  author: it-hunt
---

## Scope

Fix only selected open issues recorded on local `dev`. This is separate from `/hunt-run`: do not
start the unattended driver or change its queue. Follow `AGENTS.md`, higher-priority instructions,
and the applicable project workflow. If an issue requires a higher-risk spec or an unresolved
product decision, stop that issue and explain the next step.

## Workflow

1. Inspect local `dev`, all relevant worktrees and their status without changing them. Read `Issue.md`
   from committed `dev`, list open entries, and respect an explicit selection including “all”. If
   selection is unclear, ask; if `dev` or its issue file is missing, stop. An untracked or modified
   issue file elsewhere is not the `dev` backlog: do not silently ignore or import it; report it and
   ask the user how to reconcile it.
2. Process issues sequentially, one branch per issue. For each, use the current local `dev` tip as
   the base and create `hunt/fix-issue-<number>` in an isolated worktree. Never reuse or overwrite an
   existing branch or worktree without asking. If another issue was merged first, base the next fix
   on the updated `dev`. Respect any higher-priority permission requirements for git mutations; do
   not bypass denied operations.
3. Inspect the relevant code, tests and requirements, and check whether the issue is already fixed.
   Implement the smallest fix and focused regression tests where practical. If intent is unclear,
   ask rather than guess. Do not modify unrelated issues or incorporate unrelated changes.
4. Run relevant automated checks and record commands and outcomes. Verify the reported behavior in
   the running application through an available browser MCP, using a safe local environment and test
   account. Establish that the server and frontend assets actually serve this fix worktree and the
   current fix; another worktree, stale assets or an unknown server is not evidence. If browser MCP
   is unavailable, use another method only if it can prove the behavior, and state the limitation.
   Never claim browser verification that did not happen.
5. Only after the checks pass and behavior is verified, mark that issue `[FIXED]` in the fix branch's
   `Issue.md`, with the date and concise evidence. Preserve the report and other entries. Commit only
   the fix, relevant tests, and that status update. A failed or blocked necessary check leaves the
   issue open; do not commit a false fixed status or merge the issue. Distinguish baseline failures.
6. Automatically merge the verified commit into local `dev` if git operations are permitted and
   `dev` still points to the exact base verified by the fix. Use a fast-forward merge in the clean
   worktree where `dev` is checked out; if `dev` is not checked out, use a clean dedicated worktree.
   Never switch a dirty worktree. If `dev` moved, the merge cannot be fast-forwarded, a conflict
   arises, or the target has uncommitted changes, stop that merge and report the blocker. Do not
   reset, force, auto-resolve conflicts, or merge unverified changes. Reintegrating a moved `dev`
   requires a safe updated branch and fresh checks and behavioral verification before merging.
7. Report each issue's branch and outcome, commit and merge status, checks and behavioral evidence,
   and any blockers. Leave blocked issues open on `dev`; do not push or clean up user worktrees.

## Safety

- The requested workflow includes creating issue branches, committing verified fixes and merging them
  to local `dev` when permitted. Never push, force, reset, discard or overwrite user work.
- Do not change unrelated code, configuration, issues, or project data.
- Avoid destructive actions, external messages, real payments, and access to production. Ask before
  migrations, seeders, dependency installation, or actions with external or irreversible effects.
- Follow the user's explicit verification limits. If necessary verification is not permitted or
  unavailable, leave the affected issue open and report the blocker.
