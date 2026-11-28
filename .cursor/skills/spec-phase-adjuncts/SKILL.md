---
name: spec-phase-adjuncts
description: Maps an IT-Hunt spec-implement phase to optional domain skills (React, a11y review, TDD, debugging). Use when dispatching or executing a spec-implement phase that needs those skills. Triggers: spec-implement, spec-implementer, phase dispatch, resources/js, frontend, PHPUnit tests.
disable-model-invocation: false
metadata:
  author: it-hunt
  source: companion to spec-implement
---

# Spec-phase adjunct skills

This file is routing only. Installed skill bodies stay under `.agents/skills/`; do not paste them
into agent files. Classify **the target phase** — its tasks, **Goal**, `plan.md` `### Source Code`
files those tasks will touch, and cited SC/NFR text. Ignore the generic `Paths:` header at the top of
`tasks.md`, and ignore other phases.

Verification commands are unchanged: see `AGENTS.md` (`composer test`, `npm run types`,
`npm run format:check`, `npx eslint .`, `npm run build`).

## Installed paths

| Skill | SKILL.md |
|-------|----------|
| vercel-react-best-practices | `.agents/skills/vercel-react-best-practices/SKILL.md` |
| web-design-guidelines | `.agents/skills/web-design-guidelines/SKILL.md` |
| tdd | `.agents/skills/tdd/SKILL.md` |
| diagnosing-bugs | `.agents/skills/diagnosing-bugs/SKILL.md` |

Not installed here (do not load, do not install): `code-review`, `frontend-design`,
`improve-codebase-architecture`.

## Precedence (non-negotiable)

1. spec.md FR/NFR/SC for the phase
2. research.md **Decision** lines
3. plan.md structure tree and existing code patterns
4. Adjunct skills (vercel-react-best-practices, web-design-guidelines, tdd, diagnosing-bugs)
5. Adjunct skills must NOT widen phase scope, refactor unrelated files, or override research decisions

## Classification table (for the orchestrator)

| Trigger (any match in phase tasks, Goal, or files in plan tree) | Adjunct skills to list in dispatch |
|------------------------------------------------------------------|-------------------------------------|
| Paths/tasks mentioning `resources/js`, Inertia pages/components, Vite, React, UI, Tailwind | vercel-react-best-practices |
| SC/NFR mentioning accessibility, a11y, WCAG, keyboard, screen reader | add web-design-guidelines (review-only guidance during implement; no drive-by redesign) |
| Phase Goal or tasks explicitly require new/changed automated tests (PHPUnit/Vitest/Playwright) | tdd |
| Never by default on first implement pass | diagnosing-bugs, code-review, frontend-design, improve-codebase-architecture |

Zero matches → empty list. That is correct for a backend-only phase.

## diagnosing-bugs

Only include in a **remediation** dispatch (spec-implement step 7 bounce-back), not the first pass,
unless the user's invocation guidance asks for deep debugging.

## Dispatch payload format

When the list is non-empty, the parent **MUST** append this block to the implementer brief. Omit the
section when empty.

```
## Adjunct skills (read before implementing)
- **Skill**: `<folder-name>` — **Path**: `<repo-relative path to SKILL.md>`
- **Applies to**: `<task ids or file areas>`
- **Precedence**: spec and research override these skills.
```

Implementer must Read each listed `SKILL.md` before editing files in "Applies to".
