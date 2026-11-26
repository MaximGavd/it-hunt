# Redesign: shared components

**Slice**: 007-redesign-components | **Tier**: single | **Depends on**: 006
**Source**: boards Pipeline, Jobs, Vacancy, Profile, Applications, Dashboard, Foundations

## Goal

Build the components that appear on two or more boards once, so no page rebuilds them. They live in
`resources/js/components/`, take plain props, and use no native controls.

## Components

| Component | Used on | Contract |
|---|---|---|
| `MatchRing` | Home, Jobs, Vacancy, Dashboard, Pipeline, Applications | `score` 0 to 100 or null, `category`, `aiScored`; conic ring in the category colour; when `aiScored` is false it shows `kw` in grey; `role="img"` with an `aria-label` |
| `MatchBadge` | Jobs, Pipeline | category chip, colour from the match scale, label via `matchCategoryLabel` |
| `FactorBars` | Vacancy, Pipeline | `factors` map, optional per-factor notes; labels via `matchFactorLabel`; bar colour by value: 0.85+ success, 0.70+ strong, 0.55+ potential, else weak |
| `ChipInput` | Profile, Vacancy editor | tags with remove buttons, add on Enter or comma, backspace removes the last, `aria-label` on every remove button |
| `SegmentedControl` | Jobs, Vacancy editor, Pipeline | radio-group semantics, arrow-key navigation |
| `StepTrack` | Applications | stages applied, screening, interview, offer, hired; the current step is marked; a rejected variant |
| `StatTile` | Vacancies, Pipeline | label, value, optional delta |
| `ScopeBackdrop` | Home, auth pages | wraps the `.scope-backdrop` utility |
| `BracketFrame` | Home, Foundations | four red corner brackets around one child |

## Acceptance

- AC-1 Each component renders from props alone and is keyboard operable where interactive.
- AC-2 No colour is hardcoded; every colour comes from the CSS variables of slice 006.
- AC-3 Category and score helpers are pure functions with tests.
- AC-4 `npm run types`, `npx eslint .`, `npm run build`, the design lint and `npm test` pass.

## Decisions made

- Pure helpers (`categoryForScore`, `categoryColor`, `factorColor`) go in `resources/js/lib/labels.ts`
  and are tested in the existing `labels.test.ts`, because `vitest.config.ts` is protected and lists
  its files explicitly. Component rendering tests wait until someone adds a DOM test setup.
