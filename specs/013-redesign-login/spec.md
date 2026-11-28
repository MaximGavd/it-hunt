# Redesign: Log in

**Slice**: 013-redesign-login | **Tier**: single | **Depends on**: 006, 007, 008
**Source**: board "Log in"

## Page card

    PAGE        Log in (resources/js/pages/auth/login.tsx, layouts/auth/auth-split-layout.tsx)
    BOARDS      Log in
    STATES      empty; field errors; processing; status message (for example after a password reset)
    COMPONENTS  ScopeBackdrop, MatchRing, Button cta, Input, existing Checkbox
    KEEP        the Inertia form and its error handling; "Forgot password?"; "Remember me"; the sign-up link; the logo at the same size as in the header
    ACCEPT      1 split layout: form on the left, brand panel with scope backdrop, a sample match card and the tagline on the right
                2 password field has a labelled show/hide button
                3 "Remember me" is a custom checkbox, not the native control
                4 below the brand panel breakpoint the panel is hidden and the form stays centred
                5 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       nothing

## Decisions made

- The sample match card on the brand panel is static illustration and is marked `aria-hidden`.
