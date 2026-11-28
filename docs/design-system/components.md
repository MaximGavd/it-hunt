# Component Specs

> ⚠️ **Superseded in part by [design-rules.md](./design-rules.md):** the `cta` variant spec below
> (gradient, hover lift, hover glow, pill radius) violates design-rules §2.2/§3.2 and MUST be
> replaced with: solid `color-brand-red`, color-change-only hover, no transform, no box-shadow
> change, radius per the 12px@56px proportion (Q1). Card hover elevation/scale is likewise
> superseded by §3.5 color-shift hovers. Native `<select>` styling is banned by §3.4.

Every component below either exists in `resources/js/components/ui/*` (extend it) or is a gap to add.
All components: keyboard-operable, visible focus ring (`--ring`), token-based colors, motion within
150–300ms, and defined loading/empty/error states where applicable.

## Buttons

Extend the existing shadcn `button.tsx` (`cva` variants) with a **`cta`** variant — the premium red
gradient primary. Keep existing `default/destructive/outline/secondary/ghost/link`.

```ts
// add to buttonVariants.variants.variant
cta:
  "text-[var(--brand-foreground)] rounded-full font-semibold " +
  "bg-[image:var(--gradient-cta)] shadow-[var(--shadow-sm)] " +
  "transition-[transform,box-shadow,background-image] duration-[var(--duration-base)] " +
  "hover:bg-[image:var(--gradient-cta-hover)] hover:shadow-[var(--shadow-cta)] hover:-translate-y-0.5 " +
  "active:translate-y-0 active:scale-[0.98] " +
  "focus-visible:ring-[3px] focus-visible:ring-[color-mix(in_oklch,var(--brand-500)_50%,transparent)] " +
  "disabled:opacity-50 disabled:pointer-events-none " +
  "motion-reduce:transition-none motion-reduce:hover:translate-y-0"
```

**States (required for CTAs):**
- **Default** — red gradient, pill radius, soft shadow.
- **Hover** — brighter gradient, red glow shadow, lift `-2px` (transform only).
- **Active/pressed** — settle to `scale .98`, remove lift.
- **Focus-visible** — 3px brand-tinted ring; never remove focus outline.
- **Loading** — show a spinner + keep width stable (no layout shift); disable interaction; label to
  a `aria-busy="true"`, keep accessible name.
- **Disabled** — 50% opacity, no pointer events, `aria-disabled`.

**Rules**: one primary CTA per view/section; secondary actions use `outline`/`secondary`; destructive
uses `destructive` (never the gradient). Min touch target 44×44 (use `size` `lg` on mobile).

## Navigation

- **Top nav** (public): logo, primary links, search entry, theme toggle, auth/CTA. On scroll, becomes
  a **glass sticky** header (`--glass-bg` + blur) with `--shadow-sm`.
- **Mobile**: collapse to a Sheet (`sheet.tsx`) drawer; hamburger ≥44px; trap focus; ESC/overlay close.
- **App/dashboard**: reuse `sidebar.tsx`; collapsible; active item uses `--sidebar-primary`.
- Active state is never color-only — include weight/underline/indicator.

## Forms

Build on `input.tsx`, `label.tsx`, `select.tsx`, `checkbox.tsx`, `toggle*.tsx`.
- Every field has a programmatic `<label>` (or `aria-label`); placeholder is not a label.
- **States**: default, focus (ring), filled, error (border `--destructive` + message with `aria-
  describedby`, icon, not color-only), disabled, read-only.
- Inline validation on blur; submit disabled while invalid or pending (with loading state).
- Group related fields; keep labels above inputs for mobile; 44px min control height.

## Search (flagship experience)

A command-style search (build on Radix + `dialog`/popover). Requirements from the spec:
- **Instant suggestions** as the user types (debounced ~150ms), served by semantic + AI matching
  (001/002 search API); show a subtle loading indicator, never block typing.
- **Recent searches** (per user/session) and **Popular searches** shown on focus before typing.
- **AI semantic matching** — results include related roles (React → Frontend Engineer); mark
  AI-ranked results; fall back to keyword results labeled non-AI when AI is unavailable.
- **Keyboard navigation** — ↑/↓ to move, Enter to select, Esc to close, `/` or ⌘/Ctrl-K to open;
  full ARIA combobox/listbox roles and `aria-activedescendant`.
- **Easy filters + reset** — filter chips (seniority, stack, work type…) with a one-click "Clear all".
- **Empty/no-results** — helpful state with suggested broader queries / related roles (never a dead end).

## Cards (vacancy card is the key instance)

Build on `card.tsx`. Contains: title, company, key tags (stack/seniority/work type), salary (via
`SalaryDisplay`), "For You" badge when applicable, and a wishlist (save) button.
- **Hover**: soft elevation (`--shadow-md`) + `scale 1.01` + optional frosted overlay (transform/
  opacity only). `motion-reduce` disables the transform.
- Entire card is a link target with an accessible name; interactive controls inside (save/apply) are
  separately focusable and stop propagation.
- Skeleton variant for loading; consistent height to avoid CLS.

## Dashboards

Composed of stat tiles, cards, tables, and charts. Reserve the red accent for the single most
important metric/CTA. Lazy-load secondary analytics below the fold (perf). Use responsive grid;
stack on mobile.

## Tables (applicant lists)

- Sticky header; sortable columns (indicate sort + `aria-sort`); zebra or divider rows.
- **Virtualize/paginate** long lists (perf; constitution). Row actions in an accessible menu.
- **Mobile**: reflow to stacked cards rather than horizontal scroll where possible.
- States: loading (skeleton rows), empty (empty state), error (retry).

## Modals / Popups

Build on `dialog.tsx` / `sheet.tsx` (Radix — accessibility mostly handled). Enforce the spec's rules:
- **Animated open/close** (fade + subtle scale/slide, `--duration-slow`).
- **Click outside to close**, **ESC to close**, **visible close button** — but **never rely on the X
  alone**: provide a labeled Cancel/primary action and ensure the overlay/ESC paths work.
- Focus trap; return focus to the trigger on close; `role="dialog"` + `aria-labelledby`/`describedby`.
- Large touch targets; bottom-sheet pattern on mobile for reachability.

## Toasts (gap — add, e.g. Sonner-style)

- Non-blocking, top/bottom, auto-dismiss (with pause on hover/focus); manual dismiss; stack limit.
- Variants: success / error / info / loading — icon + text (not color-only).
- `role="status"`/`aria-live="polite"` (assertive for errors); never trap focus.
- Slide+fade in/out within motion tokens.

## Tooltips

Build on `tooltip.tsx` (Radix). Keyboard-focus + hover triggered; short delay; never contain essential
interactive content (not reachable on touch); `aria-describedby`.

## Loading skeletons

Build on `skeleton.tsx`. Match the final layout's shape/size to prevent CLS. Subtle shimmer via
`opacity` (respect reduced motion → static muted block). Use for cards, tables, profile, search.

## Empty states

Every list/collection defines one: concise icon (Lucide), a one-line explanation, and a clear next
action (e.g., "No saved jobs yet — browse jobs"). Empty ≠ error; errors get a retry.

## Icons

Lucide (per `components.json`). Default `size-4`/`size-5`; decorative icons `aria-hidden`; meaningful
icons need an accessible label. Consistent stroke width; do not mix icon sets.
