# Design Spec-Kit — UI/UX Rules

> **Purpose:** Machine-readable design specification for AI agents (Claude Code / Spec Kit).
> Every rule is normative. **MUST / MUST NOT are hard requirements.** TBD values are unresolved —
> see Open Questions before implementing anything that depends on them.
>
> **How to use with Spec Kit:** Treat this file as a design constitution. Reference it from
> `/specify` and `/plan` phases. If an implementation decision touches a TBD, **stop and ask — do
> not guess.**
>
> **Precedence:** This document is AUTHORITATIVE. Where it conflicts with the other files in
> `docs/design-system/` (tokens.md, components.md, motion-accessibility.md), THIS file wins; those
> files have been amended to defer to it. Resolved Open Questions are recorded in
> [design-rules-decisions.md](./design-rules-decisions.md).

## 1. Design Tokens

| Token | Value | Usage | Status |
|---|---|---|---|
| `color-brand-red` | TBD (hex of logo background red) | CTA background, brand accents | ⚠️ Needs exact hex (candidate: `#FB3D46` from logo SVG — Q9) |
| `color-brand-red-hover` | light-red @ opacity 0.8 | CTA hover state | ⚠️ Needs exact hex (Q8/Q9) |
| `radius-button` | 12px (at height: 56px) | Buttons | ⚠️ Scaling rule unclear (Q1) |
| `spacing-body-y` | 50px | Body padding top & bottom (header ↔ body ↔ footer separation) | ✅ Confirmed |
| `transition-default` | TBD ("as in requirements") | All hover/state transitions | ⚠️ Source doc needed (Q7) |
| `color-text-dark-theme` | white / near-white | Text + custom input controls on dark theme | ✅ Direction confirmed |
| `color-text-light-theme` | dark / near-black | Text + custom input controls on light theme | ✅ Direction confirmed |

**Rule:** Always reference tokens, never hardcode values. If a token is TBD, raise it — do not
invent a value.

## 2. Global Rules

### 2.1 Theming (Dark / Light Switcher)

- The app has two themes: dark and light, toggled by a switcher.
- On dark theme: every element defined as "dark" in light theme MUST invert to its light counterpart.
- On light theme: every element defined as "light" in dark theme MUST invert to its dark counterpart.
- The logo text MUST also switch color with the theme.
- **Exception:** `color-brand-red` (CTA, brand accents) is theme-independent — it does NOT invert.
  (Assumed — see Open Question Q3.)

### 2.2 Hover Behavior (applies to ALL interactive elements)

- `cursor: pointer` is **mandatory** on every interactive element. Never leave the default cursor.
- Hover feedback is **color change only**.
- MUST NOT use transform, position shifts, translation, or scaling on hover. **Elements never move.**
- All transitions use `transition-default` (see tokens — value currently TBD).

### 2.3 Layout Spacing

- Respect vertical rhythm between header ↔ body ↔ footer. Sections MUST NOT sit flush against each other.
- Body: `padding-top: 50px; padding-bottom: 50px;` (`spacing-body-y`).

## 3. Components

### 3.1 Buttons

| Property | Rule |
|---|---|
| Border radius | 12px when height: 56px — follow this proportion (ratio ≈ 12/56 ≈ 0.214 × height) |
| Cursor | `pointer` |
| Hover | Color change only. No transform. No box-shadow changes unless specified per variant. |

⚠️ See Open Question Q1 on how the radius/height proportion scales.

### 3.2 CTA Button (primary action)

| State | Rule |
|---|---|
| Default | Background: `color-brand-red` (same red as logo background). **Solid color only — MUST NOT use any linear/gradient background.** |
| Hover | Slightly lighter: light-red at opacity 0.8. **MUST NOT apply box-shadow.** Transition: `transition-default`. |
| Cursor | `pointer` |

### 3.3 Logo

- The logo MUST render with identical width and height everywhere it appears (fixed, consistent proportions).
- Dashboard, sidebar collapsed: the full logo MUST NOT remain visible. Either (a) hide the logo
  entirely, or (b) show only the cross sign of the logo mark. (Pick one — see Open Question Q2.)
- Login page: logo MUST use the same proportions/size as in the header — never smaller.
- Logo text color follows the active theme (see §2.1).

### 3.4 Inputs (text, number, dropdowns)

- Horizontal padding MUST be symmetric (`padding-left === padding-right`).
- No default browser controls. All embedded controls MUST be custom-styled to project style, minimal in form:
  - Dropdown arrow: custom, minimal — not the native arrow.
  - Number input spinner: exactly 2 simple arrows (one up, one down). No native spinner.
- Control color: white on dark theme, dark on light theme.

### 3.5 Cards / Blocks (vacancy cards, dashboard blocks)

| State | Rule |
|---|---|
| Hover | Block MUST NOT move (no transform/translate). Feedback = "active-like" color shift: **dark theme** → text color and border color become more white (brighter); **light theme** → text color and border color become darker. |
| Cursor | `pointer` |

### 3.6 Tags (e.g., "For You", "Remote", "Senior", "Junior", "Hybrid", "Full-time")

- Tag labels MUST be rendered with a capital letter (e.g., `remote` → `Remote`).
- ⚠️ See Open Question Q6: first-letter-only vs Title Case for multi-word tags ("For you" vs "For You").

## 4. Page-Specific Rules

### 4.1 Home — Search Section

- Background: iOS-inspired glass effect (glassmorphism: blur + translucency). It MUST look
  professional and competitive — subtle, not gimmicky. (Exact blur/opacity/border values: TBD — Q4.)
- Search button (inside the input): on hover, becomes slightly lighter. Follows all global hover rules (§2.2).

### 4.2 Vacancy Listing Page

- Search input: identical to the homepage search (§4.1), including the hover behavior described above.
- Filters ("Any seniority", "Any work type", …):
  - Dropdown items/panel MUST be styled with the same visual language as inputs (§3.4).
  - MUST NOT use native/default dropdown styles anywhere — the design must be unique to the project.
- Vacancy cards: hover per §3.5; tags per §3.6 (capitalized).
- Salary range: respect internal spacing — the min/max values MUST NOT be glued together. Add clear
  padding/gap between them. (Exact gap: TBD — Q5.)

### 4.3 Single Vacancy Page

- Tags (e.g., Junior, Hybrid, Full-time): capitalized per §3.6.
- Languages (e.g., "Languages: English"): MUST be positioned below the tag row, not inline with it.

## 5. Anti-Patterns (never do these)

- ❌ Gradient/linear background on the CTA.
- ❌ box-shadow on CTA hover.
- ❌ transform / position change on any hover state.
- ❌ Default cursor on interactive elements.
- ❌ Native browser styling for dropdown arrows, number spinners, or dropdown option lists.
- ❌ Asymmetric left/right padding in inputs.
- ❌ Shrinking the logo on the login page below its header size.
- ❌ Salary range values rendered without spacing between them.
- ❌ Lowercase tag labels.
- ❌ Hardcoding a guessed value where a token is TBD.

## Open Questions

> Answers to these are required before the affected components can be finalized. An AI agent
> encountering these MUST ask, not guess.

- **Q1 — Button radius proportion.** "12px radius at 56px height, follow this proportion" — does the
  radius scale linearly with height (radius = height × 0.214, so a 40px button gets ~8.5px), or is
  12px fixed for all button sizes? What are the allowed button heights (sm/md/lg scale)?
- **Q2 — Collapsed-sidebar logo.** Hide the logo entirely, or keep only the cross sign? If cross-only,
  is a separate SVG asset available, and what size should it render at?
- **Q3 — Theme inversion scope.** Should brand-red elements stay red in both themes (assumed yes),
  and is there a full token map of which colors invert to which (e.g., #111 ↔ #FAFAFA)? What about
  images, shadows, and borders?
- **Q4 — Glass effect parameters.** What backdrop-filter blur radius, background opacity, and border
  treatment? Is there a reference (iOS control center? a competitor site?) to match? Fallback for
  browsers without backdrop-filter support?
- **Q5 — Exact spacing values.** (a) Gap between salary min/max values. (b) Input horizontal padding
  value. (c) Gap between tags. (d) Does `spacing-body-y: 50px` apply on mobile too, or scale down?
- **Q6 — Tag capitalization.** First letter of the tag only ("For you"), or Title Case per word
  ("For You")? Enforced via CSS (`text-transform: capitalize`) or in the data layer?
- **Q7 — Transition spec.** CTA hover says "transition as in requirements" — which requirements
  document? What duration and easing (e.g., 200ms ease-in-out)? Does the same transition apply to
  all hovers globally?
- **Q8 — CTA hover color.** "Light-red, opacity 0.8" — is that (a) a lighter red hex at full opacity,
  (b) `color-brand-red` at `opacity: 0.8` on the background, or (c) opacity 0.8 on the whole button
  (which would also fade the label text — likely undesirable)?
- **Q9 — Brand red value.** Exact hex/RGB of the logo background red (`color-brand-red`), and the
  derived hover value once Q8 is answered. (Candidate from the repo's logo SVG: `#FB3D46`.)
- **Q10 — "For You" tag logic.** Is "For You" a personalization tag with conditional display logic,
  or a static label like the others?
