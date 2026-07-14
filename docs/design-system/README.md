# IT-Hunt Design System

> ⚠️ **PRECEDENCE NOTICE:** [design-rules.md](./design-rules.md) is the stakeholder-authored,
> NORMATIVE design constitution and **supersedes this file and its siblings wherever they
> conflict**. Known superseded guidance in these docs: the gradient CTA (now: solid brand red, no
> gradient, no hover shadow), hover elevation/scale on cards & buttons (now: color-change-only
> hovers, elements never move), and pill-radius CTAs (now: 12px @ 56px proportion). Check
> design-rules.md and its resolved decisions before styling anything.

The single source of truth for how IT-Hunt looks and feels. It is a **reference for every feature**
(001, 002, and beyond), not a feature itself. The goal: a premium, modern, fast, accessible,
mobile-first interface with quality comparable to Linear, Stripe, Vercel, Apple, and Fiverr.

## How this maps to the existing codebase

The starter kit already provides the foundation this system builds on — **align with it, don't
reinvent it**:

| Concern | Already in the repo | This system adds |
|---|---|---|
| Styling | Tailwind v4, `resources/css/app.css` with `@theme` + OKLCH CSS variables | Brand red + gradients, motion, glass, elevation tokens |
| Components | shadcn/Radix in `resources/js/components/ui/*` (button, card, dialog, input, select, tooltip, skeleton…) | A `cta` button variant, toast, search, empty states; state specs |
| Theming | `.dark` class + `use-appearance` hook (light/dark/system, persisted) + `HandleAppearance` middleware | Formal token mapping + dark-mode gradient rules |
| Icons | Lucide (`components.json` → `iconLibrary: lucide`) | Icon usage/sizing rules |
| Fonts | Inter (sans) + Playfair Display, loaded in `app.css` | Type scale + role assignment |

Because theming and most primitives exist, the practical work of adopting this system is: (1) add the
brand tokens, (2) add the `cta` button variant, (3) fill the gaps (toast, search, empty states), and
(4) apply the state/motion/a11y rules consistently.

## Documents

- [tokens.md](./tokens.md) — color (brand red + gradients), typography, spacing, radii, elevation, motion, glass, z-index.
- [theming.md](./theming.md) — light/dark rules, persistence, and OKLCH variable mapping.
- [components.md](./components.md) — specs + states for every common component.
- [motion-accessibility.md](./motion-accessibility.md) — animation timings, hover/glass, and WCAG 2.2 AA rules.

## Design principles

1. **Fast is a feature.** GPU-friendly animations only (`transform`/`opacity`), no layout shift, lazy
   loading, minimal JS. Ties to the constitution's Performance principle (public pages LCP < 2.0s).
2. **Accessible by default.** WCAG 2.2 AA is a gate: keyboard, focus, contrast, reduced motion,
   labeled forms. If it isn't accessible, it isn't done.
3. **Mobile-first.** Design the small screen first; scale up. Touch targets ≥ 44×44px.
4. **Subtle, purposeful motion.** 150–300ms, easing-based, never decorative to the point of noise.
   Always respect `prefers-reduced-motion`.
5. **One premium accent, used sparingly.** The red gradient is reserved for primary CTAs and key
   moments — overuse cheapens it. Everything else is calm neutrals.
6. **Restraint with effects.** Glass/frosted hovers are an accent, not a default. Use where they add
   depth (elevated cards, menus), never everywhere.
7. **Future-ready.** Tokens and components are platform-neutral so the visual language can carry into
   future iOS/Android apps.

## Brand personality

Technology · Professionalism · Trust · Growth · Simplicity · Speed. Confident but calm; premium but
not flashy; the red says "act now," the neutrals say "you can trust this."
