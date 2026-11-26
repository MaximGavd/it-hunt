# Redesign: shell (header, footer, sidebar, settings popup)

**Slice**: 008-redesign-shell | **Tier**: single | **Depends on**: 006, 007
**Source**: boards "Component · Site header", "Component · Site footer", "Component · App sidebar", "Language & currency popup"

## Goal

Restyle the four pieces every page shares. Behaviour does not change.

## Page card

    PAGE        Shell (components/app-header.tsx, app-footer.tsx, app-sidebar.tsx, nav-*.tsx, layouts/app/popups-layout/settings.tsx)
    BOARDS      Site header (guest and signed-in), Site footer, App sidebar (candidate and employer), Language & currency popup
    STATES      header: guest, signed in; footer: with and without selector chips; sidebar: expanded, collapsed (cross only), candidate groups, employer groups; popup: language tab, currency tab
    COMPONENTS  Button cta, Dialog, existing language-select
    KEEP        shared `settings` prop and POST /settings/popup; popup fade+scale 200 ms, Esc and overlay close; footer chips desktop-only (hidden below lg); one logo size everywhere; collapsed sidebar shows the cross mark only; header carries Settings and Join us or Profile, never both
    ACCEPT      1 header shows Join us for guests and Profile for signed-in users, never both
                2 footer groups Candidates, Employers, IT-Hunt as on the board
                3 sidebar items per role as on the board, active item has the red bar
                4 popup tabs switch Language and Currency without closing
                5 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       the sidebar profile-strength card waits on slice 016

## Decisions made

- Employer sidebar group label is "Hiring"; candidate group label is "Job search".
- The sidebar strength card renders only when a `profileStrength` prop is present; slice 016 supplies it.
