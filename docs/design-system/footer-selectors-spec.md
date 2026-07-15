# IT-HUNT Spec-Kit — Footer: Language & Currency Selectors

> **Purpose:** Machine-readable spec for AI agents (Claude Code / Spec Kit). Scope: footer
> language/currency switching only. Global rules from [design-rules.md](./design-rules.md)
> (hover §2.2, theming §2.1, custom input controls §3.4) apply and are not repeated.
> Companion to [header-footer-spec.md](./header-footer-spec.md).

## 1. Requirement

The footer MUST allow the user to change the language and the currency directly, via two selectors.

## 2. Component Rules

| Property | Rule |
|---|---|
| Design | Follow the website's design system — specifically the dropdown pattern from the Jobs page filters ("Any seniority" / "Any work type"): styled as inputs, unique to the project. |
| Native styles | MUST NOT use native `<select>` or default browser dropdown styling anywhere (trigger, arrow, options panel). |
| Direction | Options panel MUST open upward (drop-up), anchored above the trigger — never downward, since the footer sits at the bottom of the viewport. |
| Selection | Clicking an option applies the change immediately and closes the panel. |
| Animation | Open/close MUST be smooth and animated — no instant pop. |
| Hover / cursor | `cursor: pointer` on trigger and options; hover feedback is color change only, no transform. |
| Theming | Colors follow the active theme (arrow/text white on dark, dark on light). |

## 3. Anti-Patterns (never do these)

- ❌ Panel opening downward (falls off-screen below the footer).
- ❌ Native/default select or dropdown styles.
- ❌ Instant, non-animated open/close.
- ❌ A visual style that diverges from the Jobs-page filter dropdowns.

## Open Questions — ALL RESOLVED (2026-07-15)

| Q | Decision |
|---|---|
| **Q1 — Shared component** | *(amended)* Footer triggers keep the original chip look (label + icon); the options panel literally reuses the shared project dropdown panel (`SelectContent`) as a drop-up. |
| **Q2 — Arrow & collision** | Chevron points **up at rest** (drop-up affordance) and rotates when open; Radix collision detection **auto-flips downward** as the fallback when there is no room above. |
| **Q3 — Animation** | Same as `motion-popup`/`transition-default`: fade + zoom + slide-from-bottom, 200ms ease-in-out (built into the shared Select content). |
| **Q4 — Value source & sync** | Same single source of truth as the header popup: shared Inertia `settings` prop; writes via `POST /settings/popup` (session + 1-year cookie, HF-Q7). |
| **Q5 — Options & labels** | Languages en/ro/ru shown as "English/Romanian/Russian"; currencies EUR/USD/MDL shown compact as "€ EUR" / "$ USD" / "MDL" (HF-Q9 format). |
| **Q6 — Mobile** | *(amended)* Original visibility restored: chips desktop-only; mobile changes via the header Settings popup. |
