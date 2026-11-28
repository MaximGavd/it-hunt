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

## Header/Footer spec decisions (2026-07-15)

| Q | Decision |
|---|---|
| **HF-Q1 — Profile button** | Text button (same form as "Join us") → `/dashboard` (role-aware hub). |
| **HF-Q2 — Auth condition** | Logged in / active session (only technically detectable condition). |
| **HF-Q3/Q4 — Popup motion & overlay** | Fade + scale (0.95→1) 200ms ease-in-out via the shared Radix dialog; overlay flat black 50% (`--color-overlay`); Esc AND overlay-click close; Language↔Currency views cross-fade. |
| **HF-blue — color-accent-blue** | `#3E82FF` (the existing "light-blue"/Dashboard blue) → `--accent-blue`. |
| **HF-Q5 — Icon placement** | Footer (per existing implementation); header carries Settings + Join us/Profile. |
| **HF-Q6 — Currency icon** | Lucide `Coins` replaces the mismatched `Currency` icon. |
| **HF-Q7 — Persistence** | Server session + 1-year cookie (`settings_language`/`settings_currency`), shared via Inertia `settings` prop — single source of truth; per-user cross-device storage deferred. |
| **HF-Q8 — Options** | Languages: en/ro/ru. Currencies: EUR/USD/MDL (aligned with 002 FR-110). Labels only — full i18n later. |
| **HF-Q9 — Currency format** | Symbol + code ("€ EUR") in footer; "(symbol) Name" in the popup list. |

## Footer-selectors spec decisions (2026-07-15)

| Q | Decision |
|---|---|
| **FS-Q1** | *(amended 2026-07-15)* Footer triggers keep the ORIGINAL footer chip look (label + Globe/Coins icon, no input border); only the options PANEL reuses the shared project dropdown (`SelectContent`, drop-up). `SimpleSelect side="top"` remains available for input-style drop-ups elsewhere. |
| **FS-Q2** | Chevron up at rest, rotates when open; Radix collision auto-flip as fallback. |
| **FS-Q3** | 200ms ease-in-out (shared Select fade/zoom/slide animation). |
| **FS-Q4** | Same source of truth as popup: shared `settings` prop + `POST /settings/popup`. |
| **FS-Q5** | Languages as full names; currencies compact "€ EUR" / "$ USD" / "MDL". |
| **FS-Q6** | *(amended 2026-07-15)* Rolled back to the original visibility: footer chips are desktop-only (`hidden lg:flex`), as before; mobile users change settings via the header popup. |

## Still open (blocked work is annotated in code/docs)

- **Q3** — Full theme-inversion token map beyond the existing OKLCH pairs; images/shadows/borders.
- **Q4** — Glass effect parameters for the home search section (blur/opacity/border + reference) —
  home glass is NOT implemented until answered.
- **Q5** — Exact gaps: salary min/max gap (a plain spaced dash is used meanwhile), input horizontal
  padding value, tag gap, mobile behavior of `spacing-body-y`.
- **Q10** — "For You" tag conditional logic (arrives with 002 US1 personalization).
