---
name: hunt-run
description: Inspect, dry-run, or start the IT-Hunt unattended phase driver when explicitly requested.
---

Follow `.cursor/skills/hunt-run/SKILL.md`: show status and dry-run preflight before execution,
and execute only with the user's explicit go. The driver invokes Claude CLI by default.

For Codex, `.codex/hunt_codex.py` adapts the driver's `--claude` interface. Use its absolute
path because the driver launches it from a separate worktree. Before unattended use, the user
must review and trust the Codex hooks in the actual run worktree using `/hooks`, and verify that
both shell and `apply_patch` denials work there. Only after that review set
`HUNT_CODEX_HOOKS_VERIFIED=1` for the driver. The flag records a human verification; it does not
automatically establish hook trust. The adapter otherwise fails closed.

After preflight passes and the user explicitly authorizes execution, start from the main checkout:

```sh
HUNT_CODEX_HOOKS_VERIFIED=1 python3 scripts/hunt/run.py run --execute \
  --claude "$PWD/.codex/hunt_codex.py" --max-phases 200 --max-hours 24
```

The adapter, Codex agents, hooks, and skills must be available in the run worktree. An untracked
`.codex/` directory makes that worktree fail the clean-tree preflight; do not hide or remove it
to bypass the check.

Codex subagents inherit the parent sandbox; tester read-only behavior is instruction-based,
not an independently enforced sandbox. The adapter is not an exact substitute for Claude's
per-tool allowlist. Do not bypass failed preflight, modify protected files during a run, push,
or merge into dev or main. Report human decisions and all early stops.
