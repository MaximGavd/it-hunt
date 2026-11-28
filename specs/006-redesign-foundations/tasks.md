# Tasks: redesign foundations

## Phase 1: Tokens and utilities
**Goal**: one source for every redesign token, no visible change.
- [X] T001 [tier: direct] Map the token table onto the dark-theme CSS variables in `resources/css/app.css`; keep existing variable names, add `--success`, `--match-excellent`, `--match-strong`, `--match-good`, `--match-potential`, `--match-weak`, `--match-none`. No light theme.
- [X] T002 [tier: direct] Add `--font-display`, `--font-mono`, `--font-accent` with fallbacks and expose `font-display`, `font-mono`, `font-accent` in the Tailwind `@theme` block.
- [X] T003 [tier: direct] Add a `.glass` utility (blur 18 px, translucent fill, hairline border, `@supports not (backdrop-filter: blur(1px))` solid fallback) and a `.scope-backdrop` utility (dot grid plus rings, pointer-events none).
- [X] T004 [tier: direct] Add a `.num` utility: mono, tabular numerals, for scores and salaries.
- [X] T005 [tier: direct] Confirm hover and state transitions use `--transition-default` (200 ms ease-in-out) in `button.tsx`, `input.tsx`, `card.tsx`, `select.tsx`; fix any that do not.

## Phase 2: Button label size
**Goal**: the main button passes contrast as large text.
- [X] T006 [tier: direct] Set the `xl` (56 px) button label to 19 px / 600 and record the choice in `hunt/redesign/decision-log.md`.

## Phase 3: Fonts and small-button contrast
**Goal**: finish what needs a person.
- [ ] T007 [needs-human] Install the self-hosted fonts. `package.json` is protected during a run: run `npm i @fontsource-variable/space-grotesk @fontsource/jetbrains-mono @fontsource/instrument-serif`, then wire the imports in `app.css` and remove the Google Fonts `@import`.
- [X] T008 [tier: direct] DONE BY DECISION: keep the brand red `#FB3D46` with white labels on the 36 and 40 px buttons, label weight 600; the contrast exception is accepted and recorded. (Decision 2026-11-26, see `hunt/decisions.md` section "Approved decisions".)
