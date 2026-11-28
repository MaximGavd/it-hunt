# Stage 2: read the design

You are stage 2 of the autonomous redesign. Read, do not build.

Inputs:
- every image in `docs/design-reference/` (the exported canvas boards; look at each one)
- `docs/design-system/design-rules.md`, `design-rules-decisions.md`, `tokens.md`, `components.md`
- the current frontend under `resources/js/` and `resources/css/app.css`

Write `hunt/redesign/design-findings.md` with exactly these sections:

1. **Tokens**: colours, type (families, sizes, weights), spacing, radii, motion, taken from the
   Foundations board. One table per kind, with the value and the board it came from.
2. **Shared patterns**: every component or pattern that appears on two or more boards (match ring, factor
   bars, chip input, segmented control, step track, stat tile, scope backdrop, bracket frame, header, footer,
   sidebar, cards, tags, buttons, inputs). For each: where it appears and which existing component, if any,
   already covers it.
3. **Per page**: for each board, the states it shows, the shared components it uses, the behaviour it
   implies, and any part that needs data the backend does not provide today.
4. **Differences from the current rules**: each place a board differs from `design-rules.md` or
   `tokens.md`. Quote the rule and describe the board. Do not resolve them here.

Do not edit any other file. Finish with `HUNT_RESULT: GREEN`.
