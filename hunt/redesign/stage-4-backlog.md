# Stage 4: build the backlog

You are stage 4. Use the hunt-add skill. Inputs: `hunt/redesign/design-findings.md`,
`docs/design-system/design-rules-provisional.md`, `hunt/redesign/decision-log.md`,
`hunt/decisions.md`, and the images in `docs/design-reference/`.

Produce, in this build order, with each page on its own slice:

1. foundations: tokens, self-hosted fonts, and nothing else
2. shared components: the ones named in `design-findings.md`, section 2
3. pages: public, then candidate, then employer and HR, one slice per page, each with a page card
4. backend slices: only what the boards need that the backend lacks (match reason, skills you have or
   lack). Mark any task that waits on an open item in `hunt/decisions.md` as `[needs-human]`.

Every slice is a `specs/NNN-slug/` folder with a lean `spec.md` and a `tasks.md` in the existing format
(`## Phase N: title`, `- [ ] T001 ...`). Tag tasks with `[tier: direct|single|full]`. Pages and shared
components are `direct` or `single`; backend contracts are `full`. A page whose parts wait on a backend
slice is marked partial in its card (see the hunt-add skill).

Write `hunt/redesign/queue.md` in the format of `hunt/queue.md`, foundations first.

Do not implement anything. Finish with `HUNT_RESULT: GREEN`.
