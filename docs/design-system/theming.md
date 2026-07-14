# Theming (Light & Dark)

## What already exists (reuse it)

The repo ships a complete theming mechanism — **do not build a new one**:
- `resources/js/hooks/use-appearance.tsx` — light / dark / system, persisted (localStorage + cookie)
  and applied by toggling the `.dark` class on `<html>`.
- `resources/js/components/appearance-dropdown.tsx` and `appearance-tabs.tsx` — the UI controls.
- `app/Http/Middleware/HandleAppearance.php` — server-side awareness so SSR renders the right theme
  (no flash of wrong theme).
- `resources/css/app.css` — `:root` (light) and `.dark` OKLCH variable sets, with
  `@custom-variant dark (&:is(.dark *))`.

The design system's job is to define the **token values** for both themes and the rules below.

## Rules

1. **Never hard-code colors.** Always reference tokens (`bg-background`, `text-foreground`,
   `bg-primary`, the brand vars). This is what makes light/dark automatic.
2. **Preference is remembered.** The three modes are light / dark / **system** (follow OS). The saved
   choice persists across sessions and is honored on first paint (SSR via `HandleAppearance`) to avoid
   a flash.
3. **Brand red adapts, hue-stable.** In dark mode, brighten the CTA gradient one step so it reads on
   dark surfaces; keep the same hue and keep `--brand-foreground` near-white in both themes.
   ```css
   .dark {
     --gradient-cta:       linear-gradient(135deg, oklch(0.72 0.21 30), oklch(0.60 0.23 18));
     --gradient-cta-hover: linear-gradient(135deg, oklch(0.75 0.21 30), oklch(0.63 0.23 18));
     --shadow-cta:         0 6px 24px oklch(0.62 0.23 25 / 0.45);
   }
   ```
4. **Elevation flips strategy in dark.** Light mode separates with soft shadows; dark mode separates
   with subtle borders and lighter `--muted` surfaces (shadows nearly disappear on dark).
5. **Glass differs per theme.** `--glass-bg` derives from `--background` via `color-mix`, so it tracks
   the theme automatically; verify contrast of any text over glass in both themes.
6. **Contrast is checked in both themes.** Every token pairing (text on surface, text on brand) must
   pass WCAG 2.2 AA in light AND dark. Validate when changing any token.

## Adding brand tokens

Add the brand variables to **both** `:root` and `.dark` in `app.css`, then expose them through
`@theme` (e.g. `--color-brand: var(--brand-500)`) so Tailwind utilities like `bg-brand` and the `cta`
button variant can consume them.
