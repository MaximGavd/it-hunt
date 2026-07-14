# Design Rules — Resolved Decisions

Answers to [design-rules.md](./design-rules.md) Open Questions. Each entry is normative once
recorded here. Session: 2026-07-14.

| Q | Decision |
|---|---|
| **Q1 — Button radius** | **Proportional**: `radius = height × 0.214`, rounded to whole px. Current size scale: sm 32px→7px, default 36px→8px, lg 40px→9px, xl/hero 56px→12px. |
| **Q6 — Tag capitalization** | **First-letter-only via shared formatter** (`resources/js/lib/labels.ts`): `remote`→`Remote`, `full-time`→`Full-time`, `for you`→`For you`. Underscores become spaces. NOT CSS `text-transform: capitalize` (would produce "Full-Time"). |
| **Q7 — transition-default** | **200ms ease-in-out**, applied globally to all hover/state transitions (`--transition-default`). |
| **Q8 — CTA hover semantics** | **(a) a lighter red hex at full opacity** — never background opacity, never whole-button opacity (text must not fade). |
| **Q2 — Collapsed-sidebar logo** | **Cross-only mark** (`app-logo-mark.tsx`, the four red paths of the logo SVG, viewBox 0 0 37 45). Expanded sidebar shows cross + "ITHunt" text; collapsed shows only the cross. Decided 2026-07-14 (dashboard requirements). |
| **Q9 — Brand red** | `color-brand-red = #FB3D46` (confirmed — from the logo SVG mark). Hover: `#FC646B` (≈ white 20% over #FB3D46, full opacity). Theme-independent (does not invert). |

**Additional decision (2026-07-14, dashboard requirements):** the appearance switcher is removed — the platform is **dark-theme only**. design-rules §2.1 light-theme inversion rules apply only if a light theme is ever reintroduced.

## Still open (blocked work is annotated in code/docs)

- **Q3** — Full theme-inversion token map beyond the existing OKLCH pairs; images/shadows/borders.
- **Q4** — Glass effect parameters for the home search section (blur/opacity/border + reference) —
  home glass is NOT implemented until answered.
- **Q5** — Exact gaps: salary min/max gap (a plain spaced dash is used meanwhile), input horizontal
  padding value, tag gap, mobile behavior of `spacing-body-y`.
- **Q10** — "For You" tag conditional logic (arrives with 002 US1 personalization).
