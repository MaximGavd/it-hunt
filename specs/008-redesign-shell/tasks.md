# Tasks: redesign shell

## Phase 1: Header and footer
**Goal**: restyled, same behaviour.
- [X] T001 [tier: single] Restyle `app-header.tsx`: translucent bar with hairline border, logo, primary nav (Find jobs, For employers, How matching works), Settings chip showing language and currency, Join us (cta) or Profile.
- [X] T002 [tier: single] Restyle `app-footer.tsx`: brand column, three link groups, bottom row with the language and currency drop-up chips (desktop only).

## Phase 2: Sidebar and popup
**Goal**: dashboard shell and settings popup.
- [X] T003 [tier: single] Restyle `app-sidebar.tsx` and `nav-main.tsx`: group label, 42 px items, active item with the red bar, role-aware item lists, collapsed cross-only mark.
- [X] T004 [tier: single] Add the optional profile-strength card to the sidebar footer, rendered only when `profileStrength` is passed.
- [X] T005 [tier: single] Restyle the settings popup (`popups-layout/settings.tsx`): two tabs, radio list rows with code chip and checked dot.

## Phase 3: Checks
**Goal**: nothing regressed.
- [ ] T006 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test`, the design lint and `composer test`; fix anything the slice introduced.
