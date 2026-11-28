---
name: spec-implement
description: Implement exactly one IT-Hunt spec phase with separate implementer and independent tester, then stop at the checkpoint.
---

Follow `.cursor/skills/spec-implement/SKILL.md` and the repository `AGENTS.md`.
In Codex, dispatch the project implementer and tester agents sequentially, using the names
defined in the current worktree's `.codex/agents/` files.
Pass each a self-contained brief; wait for the implementer before dispatching the tester.
The tester must not modify application code. If the agents or required tools are unavailable,
stop and report the blocker rather than substituting a self-review. Do not run git mutations.
For lean hunt slices, use the spec and task acceptance criteria in place of absent optional files.
