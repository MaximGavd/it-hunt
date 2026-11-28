# IT-Hunt agent guidance

Read the current `specs/<NNN>-<slug>/plan.md` before implementing spec-driven work. The matching
`spec.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, and `tasks.md` are the
feature contract.

Project workflows:

- `/spec-add <feature request>` creates planning documents only and waits at its clarification and
  file-plan gates.
- `/spec-implement <spec number> [guidance]` implements exactly one phase, then independently tests
  it and stops at the phase checkpoint. Phases that touch the frontend may load project adjunct
  skills (React/a11y/TDD) via the dispatch brief; see `.cursor/skills/spec-phase-adjuncts/`.

Canonical local commands:

- `composer dev` starts Laravel, the queue listener, Pail, and Vite.
- `composer test` runs the PHP test suite.
- `npm run types` checks TypeScript.
- `npm run format:check` checks formatting.
- `npx eslint .` checks lint without modifying files. The `npm run lint` script uses `--fix`.
- `npm run build` verifies the frontend production build.

Do not edit `vendor/`, generated files under `public/build/`, or dependency caches. Do not run git
mutations unless the user explicitly asks.

## Coding-agent workflow

Project skills live in `.cursor/skills/`. Cursor subagents live in `.cursor/agents/`. Claude Code
uses `.claude/`: `.claude/skills/<name>` links to the same skill directory (one copy), and
`.claude/agents/` holds the same two agents (`spec-implementer`, `spec-tester`) with the same body
text and Claude frontmatter (`disallowedTools` in place of `readonly`). An edit to an agent body
goes into both files. `CLAUDE.md` imports this file.

Third-party skills installed for this repo live in `.agents/skills/` and are pinned in
`skills-lock.json`: `tdd`, `diagnosing-bugs`, `vercel-react-best-practices`,
`web-design-guidelines` (phase adjuncts, routed by `spec-phase-adjuncts`), and `playwright-cli`
(the tester's browser in Claude Code).

| Invoke | Does |
|---|---|
| `/spec-add <feature request>` | Plan only. Stops at the clarification gate and the file-plan gate. |
| `/spec-implement <NNN> [guidance]` | One phase: `spec-implementer` builds, `spec-tester` verifies against `quickstart.md`, at most one remediation round, then stops. |
| `/hunt-add <request>` | Plans a backlog for the unattended loop: lean slices, page cards, tiers, dependencies, `[needs-human]` flags, and `hunt/queue.md`. Planning files only. |
| `/hunt-run` | Starts or inspects `scripts/hunt/run.py`. The driver runs each phase in a fresh session; this skill never runs the loop itself. |

## Choosing how much process to use

Pick the lightest tier that fits. The full spec loop is for work where a wrong answer is costly, not
for every change.

| Tier | Use for | How |
|---|---|---|
| 0 · direct | UI restyling, copy, bug fixes touching 3 files or fewer | Edit directly. `docs/design-system/design-rules.md` and the redesign canvas are the contract. Run `npm run types`, `npx eslint .`, `npm run build`. |
| 1 · single agent | Ordinary features with no new contract | One agent, `tdd` skill, no subagents. Run `composer test` and the tier 0 checks, then stop. |
| 2 · full loop | Data model, auth and permissions, AI matching, money, translation | `/spec-add` or `/hunt-add`, then `/spec-implement`. |

When unsure between two tiers, take the lower one and say so.

Keeping the full loop cheap: the orchestrator passes the spec folder path and the target phase's
tasks, not the whole folder. `spec-tester` reads only the `SC-` ids its phase owns. At most one
remediation round, then report RED. Small specs need only `spec.md` and `tasks.md`.

## Unattended runs (hunt)

`python3 scripts/hunt/run.py` works through `hunt/queue.md`, one phase per fresh `claude -p` session,
on a `hunt/YYYY-MM-DD` branch, in its own git worktree (`<repo>-hunt`) so the user's checkout is never
touched. It is a dry run unless `--execute` is given. Rules that hold for a run:

- Agents never run git; the driver commits, one commit per GREEN phase, and never pushes. Merging into
  `dev` is a human decision, through a pull request.
- `docs/design-system/design-rules.md`, `design-rules-decisions.md`, `scripts/hunt/`, `.claude/`, the
  test, lint and type configuration, and this file are protected during a run
  (`.claude/hooks/hunt_guard.py`). A run proposes design rules in
  `docs/design-system/design-rules-provisional.md`; a human promotes them.
- Anything only a person can supply goes in `hunt/decisions.md` and its phase is skipped, not guessed.
  Only that phase is parked; later independent phases still run. A phase that ticked tasks which then
  pass every independent check is merged as partial before it is parked.
  That means a conflict with an explicit requirement, missing access, product behaviour nobody has
  defined, or real data, money or privacy.
- Known failures in types, lint and format are ratcheted in `hunt/checks.json`: they may not grow.
