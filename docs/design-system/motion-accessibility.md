# Motion & Accessibility

> ⚠️ **Superseded in part by [design-rules.md](./design-rules.md) §2.2:** hover feedback is
> **color change only** — the hover lift/scale patterns described below MUST NOT be used. Elements
> never move on hover. `cursor: pointer` is mandatory on every interactive element. Transition
> timing pends design-rules Q7.

## Motion

**Budget**: all transitions 150–300ms, easing-based, using the motion tokens in
[tokens.md](./tokens.md). Motion should clarify (where did this come from, what changed), never
decorate to the point of noise.

**Performance rule (hard):** animate **only `transform` and `opacity`** — these are GPU-composited and
don't trigger layout/paint. Never animate `width`, `height`, `top`, `left`, `margin`, or box-shadow
geometry in ways that reflow. Promote animating layers with `will-change: transform` sparingly.

**What to animate:**
- Buttons/CTAs — hover lift + gradient shift (`--duration-base`).
- Cards — hover elevation + `scale 1.01` (`--duration-fast`).
- Search — suggestion list fade/slide in (`--duration-fast`).
- Modals/sheets — fade + subtle scale/slide (`--duration-slow`).
- Page transitions — short cross-fade; avoid long or blocking transitions.
- Toasts/notifications — slide + fade.

**Reduced motion (required):** honor `prefers-reduced-motion: reduce`. Provide instant/near-instant
alternatives — keep opacity fades (cheap, non-vestibular) but drop translate/scale/parallax.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
Tailwind: pair motion utilities with `motion-reduce:transition-none` / `motion-reduce:transform-none`.

## Hover & glass

- **Soft elevation + small scale** on interactive surfaces (see cards/buttons).
- **Frosted glass** (`--glass-*`) only on floating/elevated surfaces (sticky header, menus, elevated
  hover cards) — an accent, not a default. Always: solid fallback where `backdrop-filter` is
  unsupported, and sufficient contrast for any text over glass.
- Hover effects are enhancements — the UI must be fully usable without hover (touch/keyboard).

## Accessibility — WCAG 2.2 AA (gate, not backlog)

**Keyboard**
- Everything operable by keyboard; logical tab order; no traps (except intentional modal focus traps
  that release on close and restore focus to the trigger).
- Visible focus on every focusable element (`--ring`, 3px). Never `outline: none` without a replacement.
- Shortcuts: `/` or ⌘/Ctrl-K opens search; Esc closes overlays.

**Semantics & screen readers**
- Semantic HTML first (`<button>`, `<nav>`, `<main>`, headings in order). ARIA only to fill gaps.
- Search = combobox/listbox with `aria-activedescendant`; tables use `<th scope>` + `aria-sort`;
  dialogs use `role="dialog"` + `aria-labelledby`/`aria-describedby`; toasts use `aria-live`.
- Icon-only controls have accessible names; decorative icons are `aria-hidden`.

**Perceivable**
- Contrast ≥ 4.5:1 text / 3:1 large text & UI, in **both** themes (verify brand red pairings).
- **Never color-only**: status, errors, active nav, and validation always pair color with icon/text.
- Respect user font-size / zoom to 200% without loss of content.

**Forms**
- Programmatic labels, error text tied via `aria-describedby`, `aria-invalid` on error, inline and
  summary errors; don't block paste; clear required-field indication.

**Motion & targets**
- `prefers-reduced-motion` honored (above). Touch targets ≥ 44×44px with adequate spacing.

**Testing**
- Automated axe checks in CI (zero new violations blocks merge) + manual keyboard and screen-reader
  passes on core flows (search → vacancy → apply; HR pipeline; auth). Ties to the constitution's
  Accessibility quality gate.

## Performance (design-side)

Lazy-load below-the-fold and secondary analytics; optimized/inline SVGs; no layout shift (reserve
space, size media, stable skeletons); minimal JS (prefer CSS for state where possible); code-split
heavy views. Targets: public pages LCP < 2.0s (constitution), INP < 200ms, CLS < 0.1.
