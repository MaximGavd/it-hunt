# Redesign: Account settings

**Slice**: 018-redesign-account | **Tier**: single | **Depends on**: 006, 007, 008
**Source**: board "Account settings"

## Page card

    PAGE        Account settings (resources/js/pages/settings/profile.tsx, settings/password.tsx, layouts/settings/layout.tsx)
    BOARDS      Account settings
    STATES      saved; validation errors; delete confirmation
    COMPONENTS  Input, Button, Dialog, existing language-select, tab links
    KEEP        the existing profile and password routes and validation; email verification notice; delete account with a confirmation dialog; the shared `settings` prop for language and currency
    ACCEPT      1 page header "Settings" with the three tabs Profile, Password, Language & currency
                2 each section is a card: title and help text on the left, form on the right
                3 the language and currency fields use the shared `settings` state and POST /settings/popup, not a new endpoint
                4 delete account sits in a separate danger card with an outlined rose button, never brand red
                5 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       nothing

## Decisions made

- The tabs are anchor links within one scrolling page on the board; the real app has separate routes
  for profile and password, so the tabs link to those routes and the active tab follows the URL.
