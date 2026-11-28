@AGENTS.md

## Claude Code

AGENTS.md above is the project instruction set. This section only maps it onto Claude Code; it adds
no rule and changes none.

- Skills: `.claude/skills/<name>` is a symlink to `.cursor/skills/<name>` (one copy). The vendored
  ones (`tdd`, `diagnosing-bugs`, `vercel-react-best-practices`, `web-design-guidelines`,
  `playwright-cli`) link to `.agents/skills/`. Paths written as `.cursor/skills/...` inside a skill
  resolve to the same file.
- Subagents: `.claude/agents/` has the same two agents as `.cursor/agents/`, same body text. Only
  the frontmatter differs: `disallowedTools` replaces `readonly`/`is_background`. No agent may start
  another agent. `spec-tester` keeps Edit/Write only for its spec folder's `regression.md`; the
  `/spec-implement` scope check enforces that.
- Dispatch: `/spec-implement` launches each subagent with the Agent tool
  (`subagent_type: spec-implementer` or `spec-tester`) and waits for its result.
- Subagents cannot ask the user. They return **Open decisions**; the skill that launched them asks
  the user and stops.
- Questions: `/spec-add` uses `AskUserQuestion` for its clarification gate, at most four questions
  per call.
- Browser for `spec-tester`: `playwright-cli -s=spec-tester` in its own session, never Claude in
  Chrome. Not installed means that step is `BLOCKED`.
- `.claude/settings.json` denies git checkout/restore/reset/clean/stash, kill/pkill, sourcing
  `.env`, reading `.env`, and writes to `vendor/`, `public/build/` and `.specify/`. It asks before
  git add/commit/push and other git mutations.
- The hook `.claude/hooks/human_gate.py` asks a human before any edit to an existing spec contract
  file (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `source-brief.md`, `quickstart.md`,
  `contracts/`), any `tasks.md` change beyond checkbox state, and any whole-file rewrite of
  `regression.md`. Creating new files passes, so `/spec-add` writes a fresh folder after its
  file-plan gate.
- `hunt-add` and `hunt-run` are linked into `.claude/skills/` like the others. The hook
  `.claude/hooks/hunt_guard.py` does nothing unless `HUNT_RUN=1`, which only `scripts/hunt/run.py`
  sets; inside a run it denies, never asks, writes to the protected files and every git change.
- Agent SDK: leave `settingSources` unset or include `"project"`, or none of the above loads. Wire
  `canUseTool` to a human so the hook's prompts reach one.
