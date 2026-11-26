# Tasks: redesign fidelity pass

## Phase 1: Shell: header and footer
**Goal**: the code matches the board source.
- [X] T001 [tier: single] Compare resources/js/components/app-header.tsx and app-footer.tsx with the board source `docs/design-reference/boards/SiteHeader.dc.html` and `docs/design-reference/boards/SiteFooter.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. Footer: brand column with the tagline 'The IT job platform built for Moldova. AI-matched, fast, and free for candidates.'; group headings in mono uppercase 12 px; the bottom line '(c) 2026 IT-Hunt. Made in Chisinau.' (year from the format helper); transparent language and currency chips. Header: copy, spacing and heights as in the board. Run the tier checks for the files you touched.

## Phase 2: Shell: sidebar and settings popup
**Goal**: the code matches the board source.
- [X] T002 [tier: single] Compare resources/js/components/app-sidebar.tsx, nav-main.tsx, popups-layout/settings.tsx with the board source `docs/design-reference/boards/AppSidebar.dc.html` and `docs/design-reference/boards/SettingsPopup.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. Run the tier checks for the files you touched.

## Phase 3: Home
**Goal**: the code matches the board source.
- [X] T003 [tier: single] Compare resources/js/layouts/app/app-home-content.tsx with the board source `docs/design-reference/boards/Main.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. Hero eyebrow 'AI matching . Free for candidates', headline, the search bar with region and 'Search jobs', the 'Try' chips, the 'Plain language works' parse demo; section eyebrows '01 - Your feed', '02 - How matching works', '03 - For employers'; the three-step cards with their mini mockups; the employer block and sample pipeline; 'Browse by role'; the sponsor block. Run the tier checks for the files you touched.

## Phase 4: Jobs
**Goal**: the code matches the board source.
- [X] T004 [tier: single] Compare resources/js/pages/search.tsx and layouts/app/app-search-content.tsx with the board source `docs/design-reference/boards/Jobs.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. Run the tier checks for the files you touched.

## Phase 5: Vacancy
**Goal**: the code matches the board source.
- [X] T005 [tier: single] Compare resources/js/pages/vacancy.tsx with the board source `docs/design-reference/boards/Vacancy.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. Run the tier checks for the files you touched.

## Phase 6: Login
**Goal**: the code matches the board source.
- [X] T006 [tier: single] Compare resources/js/pages/auth/login.tsx, layouts/auth/auth-split-layout.tsx with the board source `docs/design-reference/boards/Login.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. Run the tier checks for the files you touched.

## Phase 7: Register
**Goal**: the code matches the board source.
- [X] T007 [tier: single] Compare resources/js/pages/auth/register.tsx with the board source `docs/design-reference/boards/Register.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. The role choice on the board was dropped by decision; keep it dropped. Run the tier checks for the files you touched.

## Phase 8: Dashboard
**Goal**: the code matches the board source.
- [X] T008 [tier: single] Compare resources/js/pages/dashboard.tsx with the board source `docs/design-reference/boards/Dashboard.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. The notifications bell was dropped by decision; keep it dropped. Run the tier checks for the files you touched.

## Phase 9: Profile
**Goal**: the code matches the board source.
- [X] T009 [tier: single] Compare resources/js/pages/candidate/profile.tsx with the board source `docs/design-reference/boards/Profile.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. The resume section was dropped by decision. Run the tier checks for the files you touched. The board shows number fields: use the shared `NumberInput` (its `prefix` prop exists), never `type="number"`; the design lint fails on it.

## Phase 10: Applications
**Goal**: the code matches the board source.
- [X] T010 [tier: single] Compare resources/js/pages/candidate/applications.tsx with the board source `docs/design-reference/boards/Applications.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. Run the tier checks for the files you touched.

## Phase 11: Account
**Goal**: the code matches the board source.
- [X] T011 [tier: single] Compare resources/js/pages/settings/ with the board source `docs/design-reference/boards/Account.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. Run the tier checks for the files you touched.

## Phase 12: Employer vacancies
**Goal**: the code matches the board source.
- [X] T012 [tier: single] Compare resources/js/pages/employer/vacancies/ with the board source `docs/design-reference/boards/EmployerVacancies.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. Run the tier checks for the files you touched.

## Phase 13: Vacancy editor
**Goal**: the code matches the board source.
- [ ] T013 [tier: single] Compare resources/js/pages/employer/vacancies/form.tsx with the board source `docs/design-reference/boards/VacancyEditor.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. The description toolbar and the AI draft were dropped by decision. Also build the Matching check component (spec 020 T005): the three rules already exist as `matchingChecks` in `resources/js/lib/vacancy-preview.ts`; the translation budget now allows its labels. Run the tier checks for the files you touched.

## Phase 14: Pipeline
**Goal**: the code matches the board source.
- [ ] T014 [tier: single] Compare resources/js/pages/hr/ with the board source `docs/design-reference/boards/Pipeline.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. The resume link was dropped by decision. Run the tier checks for the files you touched.

## Phase 15: Company
**Goal**: the code matches the board source.
- [ ] T015 [tier: single] Compare resources/js/pages/employer/company.tsx with the board source `docs/design-reference/boards/Company.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. Run the tier checks for the files you touched.

## Phase 16: Templates
**Goal**: the code matches the board source.
- [ ] T016 [tier: single] Compare resources/js/pages/employer/templates.tsx with the board source `docs/design-reference/boards/Templates.dc.html`. Fix every difference in copy, structure, order, spacing, colour, radius and font role. Run the tier checks for the files you touched.

## Phase 17: Checks
**Goal**: nothing regressed.
- [ ] T017 [tier: single] Run `npm run types`, `npx eslint .`, `npm run build`, `npm test` and `composer test`; fix anything the slice introduced.
