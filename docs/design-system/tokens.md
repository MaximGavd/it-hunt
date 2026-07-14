# Design Tokens

Tokens are defined as CSS custom properties in `resources/css/app.css` (Tailwind v4 `@theme` + `:root`
/ `.dark`). Values use **OKLCH** to match the existing palette. Hex approximations are given for
reference only — OKLCH is authoritative.

## Color

### Neutrals (already in the repo — keep)
The existing neutral scale drives surfaces and text: `--background`, `--foreground`, `--card`,
`--popover`, `--muted`, `--muted-foreground`, `--border`, `--input`, `--ring`. Do not replace these;
the brand color is layered on top.

### Brand red (new — the premium accent)

> ⚠️ **Superseded in part by [design-rules.md](./design-rules.md) §3.2:** the CTA background MUST be
> **solid `color-brand-red`** — the `--gradient-cta` tokens below MUST NOT be used on CTAs, and CTA
> hover MUST NOT add box-shadow. Exact brand hex + hover value pending design-rules Q8/Q9.

Reserved for primary CTAs and key emphasis. Add to `:root`:

```css
/* Brand red scale (OKLCH) */
--brand-400: oklch(0.70 0.20 27);   /* ~#FF5A5A  hover-light */
--brand-500: oklch(0.62 0.23 25);   /* ~#EF3B45  base        */
--brand-600: oklch(0.55 0.23 20);   /* ~#D91E3A  pressed     */
--brand-foreground: oklch(0.985 0 0); /* text on red = near-white */

/* Premium CTA gradient (135°, warm red → deeper crimson) */
--gradient-cta:        linear-gradient(135deg, oklch(0.68 0.21 30), oklch(0.56 0.23 18));
--gradient-cta-hover:  linear-gradient(135deg, oklch(0.71 0.21 30), oklch(0.59 0.23 18));

/* Subtle brand tint for backgrounds/badges */
--brand-subtle:        oklch(0.62 0.23 25 / 0.10);
```

- **Contrast**: `--brand-foreground` on `--brand-500`/gradient meets WCAG AA for large text and UI;
  verify AA (4.5:1) for any small text on red — prefer ≥16px semibold on CTAs.
- **Dark mode**: brighten the gradient slightly (see [theming.md](./theming.md)) so it doesn't muddy on
  dark surfaces; keep the same hue.
- Note: the repo's `--destructive` is also red — keep it distinct. **Brand red = "primary action";
  destructive red = "dangerous action" (delete)**. Never use the gradient for destructive actions.

### Elegant surface gradients (subtle, for hero/section backgrounds)
```css
--gradient-surface: linear-gradient(180deg, var(--background), color-mix(in oklch, var(--muted) 40%, var(--background)));
```
Keep surface gradients low-contrast and behind content; never compete with the CTA.

### Semantic status
Success / warning / info reuse chart-hue tokens or add `--success`, `--warning`, `--info` following
the same OKLCH pattern. Status must never be conveyed by color alone (pair with icon/text).

## Typography

- **Sans (UI/body)**: Inter (already loaded) — `--font-sans`.
- **Display (marketing headings only)**: Playfair Display (already loaded) — use sparingly for hero
  headlines; product UI stays on Inter.

Type scale (rem, 1rem = 16px):

| Token | Size / line-height | Use |
|---|---|---|
| `text-xs`  | 0.75 / 1rem     | captions, meta |
| `text-sm`  | 0.875 / 1.25rem | secondary text, table cells |
| `text-base`| 1 / 1.5rem      | body |
| `text-lg`  | 1.125 / 1.75rem | lead text |
| `text-xl`  | 1.25 / 1.75rem  | card titles |
| `text-2xl` | 1.5 / 2rem      | section headings |
| `text-3xl+`| 1.875+ / tight  | page/hero headings |

Weights: 400 body, 500 UI labels, 600 emphasis/CTA, 700 headings. Responsive: scale headings down one
step on mobile to avoid overflow.

## Spacing

4px base scale (Tailwind default): `0,1,2,3,4,6,8,12,16,24…` → `0, 4px, 8px, 12px, 16px, 24px, 32px…`.
Section padding: `px-4` mobile → `px-6/px-8` tablet → centered `max-w-*` container on desktop.

## Radii

Driven by the existing `--radius: 0.625rem` (10px): `--radius-sm/md/lg` derive from it.
- Buttons/inputs: `--radius-md`.
- **CTAs: fully rounded** — `rounded-full` or `--radius-lg`+ for the premium pill look the spec calls for.
- Cards/modals: `--radius-lg`.

## Elevation (shadows)

Soft, layered, low-opacity — no harsh drop shadows.
```css
--shadow-sm:  0 1px 2px oklch(0 0 0 / 0.06);
--shadow-md:  0 4px 12px oklch(0 0 0 / 0.08);
--shadow-lg:  0 12px 32px oklch(0 0 0 / 0.12);
--shadow-cta: 0 6px 20px oklch(0.62 0.23 25 / 0.35);  /* red glow under CTA on hover */
```
Dark mode: reduce shadow opacity and lean on borders/`--muted` for separation.

## Motion tokens

```css
--ease-standard: cubic-bezier(0.2, 0, 0, 1);
--ease-emphasized: cubic-bezier(0.2, 0, 0, 1.2);   /* subtle overshoot for entrances */
--duration-fast: 150ms;    /* hovers, small state changes */
--duration-base: 220ms;    /* buttons, dropdowns */
--duration-slow: 300ms;    /* modals, page transitions */
```
All within the spec's 150–300ms range. Animate only `transform` and `opacity`. See
[motion-accessibility.md](./motion-accessibility.md).

## Glass / frosted (use sparingly)

```css
--glass-bg:     color-mix(in oklch, var(--background) 70%, transparent);
--glass-border: color-mix(in oklch, var(--border) 60%, transparent);
--glass-blur:   12px;   /* backdrop-filter: blur(var(--glass-blur)) saturate(140%) */
```
Apply to floating surfaces (sticky header on scroll, menus, elevated hover cards). Always provide a
solid fallback where `backdrop-filter` is unsupported, and never place low-contrast text on glass.

## Z-index scale

```css
--z-base: 0; --z-dropdown: 1000; --z-sticky: 1100; --z-overlay: 1200;
--z-modal: 1300; --z-popover: 1400; --z-toast: 1500; --z-tooltip: 1600;
```
