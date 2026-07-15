# IT-HUNT Spec-Kit — Header & Footer (Language / Currency)

> **Purpose:** Machine-readable spec for AI agents (Claude Code / Spec Kit). Companion to
> [design-rules.md](./design-rules.md) — all global rules there (hover §2.2, theming §2.1,
> transitions, cursor, tokens) apply here and are not repeated.
> MUST / MUST NOT are hard requirements. TBD values are unresolved — see Open Questions before
> implementing anything that depends on them. Resolved decisions are recorded in
> [design-rules-decisions.md](./design-rules-decisions.md).

## 1. New / Updated Design Tokens

| Token | Value | Usage | Status |
|---|---|---|---|
| `color-accent-blue` | `#3E82FF` (`--accent-blue`) | Settings popup accents — MUST match Dashboard styling | ✅ Resolved |
| `color-overlay` | `rgb(0 0 0 / 0.5)` (`--color-overlay`) | Backdrop behind open Settings popup | ✅ Resolved (flat, 50%) |
| `motion-popup` | fade + scale (0.95→1), 200ms ease-in-out | Popup open/close + Language↔Currency switch animation | ✅ Resolved (via dialog.tsx) |
| `default-language` | English | Fallback when user has made no choice | ✅ Confirmed |
| `default-currency` | EUR (€) | Fallback when user has made no choice | ✅ Confirmed |

## 2. Header — Right Side

Order: Settings trigger, then Join us / Profile button.

### 2.1 Join us / Profile Button (auth-dependent)

| Auth state | Rendered button | Target |
|---|---|---|
| Guest | Join us | Log-in / Sign-up page |
| Authenticated | Profile (replaces Join us — the two MUST NOT appear together) | `/dashboard` (text button, same form as Join us — Q1 resolved) |

- Detection MUST be based on the current session/auth state ("signed up but not logged in" is not
  detectable — logged in is the only condition, Q2).
- The swap MUST happen without layout shift.
- Hover/cursor per global rules (pointer, color change only, no transform).

### 2.2 Settings Trigger + Popup

**Popup — visual**: MUST follow the Dashboard design language with the blue accent
(`color-accent-blue`). No one-off styles. Professional: consistent padding, radius, typography.

**Popup — behavior**

| Event | Behavior |
|---|---|
| Open | Animates in (`motion-popup`); dark overlay (`color-overlay`) MUST cover the page behind it. |
| Click on overlay | Popup closes (animated out), overlay removed. |
| Open/close animation | Smooth per `motion-popup` — MUST NOT pop in/out instantly. |

**Popup — content**
- MUST display the currently active Language and Currency; defaults English / EUR when unchosen.
- Language↔Currency view switch MUST be smooth/animated (`motion-popup`). The current hard/instant
  switch is a defect — replace it.

### 2.3 Globe & Currency Icons

- Globe (language) + currency icon on the right side (placement was ambiguous — resolved: they live
  in the FOOTER in the current implementation; see Q5 resolution).
- The current currency icon MUST be replaced — it does not match the design. Choose an icon
  consistent with the project icon set (Lucide), minimal, theme-aware (Q6).
- The globe icon stays as is.

## 3. Footer — Language & Currency Display

- Footer MUST display the chosen language and currency (same values as the popup).
- Current behavior is broken — fix required:
  - Footer MUST read from the same single source of truth as the popup (no duplicated state).
  - Popup changes MUST update the footer immediately, without page reload.
  - No stored choice → defaults English / EUR.
  - The choice MUST persist across page loads (storage: Q7).

## 4. Anti-Patterns (never do these)

- ❌ Showing "Join us" and "Profile" simultaneously, or "Join us" to a logged-in user.
- ❌ Opening the popup without the dark overlay, or an overlay that doesn't close on click.
- ❌ Instant (non-animated) popup open/close or Language↔Currency switching.
- ❌ Introducing a new blue that differs from the Dashboard blue.
- ❌ Footer maintaining its own language/currency state separate from the popup.
- ❌ Keeping the current mismatched currency icon.
- ❌ Hardcoding values where a token is TBD.

## Open Questions

**All resolved (2026-07-15)** — see the "Header/Footer spec decisions" table in
[design-rules-decisions.md](./design-rules-decisions.md).

*Version 0.2 — all TBDs resolved and implemented. Cross-references design-rules.md.*
