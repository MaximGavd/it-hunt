# hunt pending

Written by `scripts/hunt/run.py` (updated 2026-11-26 21:32). Everything above the last heading is regenerated; the last section is hand-maintained.

## Waiting for a human decision

Open decisions in `hunt/decisions.md` (the file holds the options and the recommended default):

- **D1** Provider for matching and parsing
- **D2** Model per task
- **D3** Embeddings
- **D4** Database for vectors
- **D5** What the model sees
- **D6** Budget and caps
- **D7** "For you" threshold and wording
- **D8** Translation provider key for i18n:fill (spec 005, T021, T038, T043)
- **D9** `application-mcp` needs an MCP endpoint the application does not have (spec 003, T007, SC-202)
- **R1** fonts
- **R2** contrast on small buttons (decided by default, see Approved decisions; change it if you disagree)
- **R3** benefits cards (decided by default, see Approved decisions; change it if you disagree)
- **R4** save and share (decided by default, see Approved decisions; change it if you disagree)
- **R5** role choice at sign-up (decided by default, see Approved decisions; change it if you disagree)
- **R6** notifications bell (decided by default, see Approved decisions; change it if you disagree)
- **R7** profile strength (decided by default, see Approved decisions; change it if you disagree)
- **R8** skill suggestions (decided by default, see Approved decisions; change it if you disagree)
- **R9** description format (decided by default, see Approved decisions; change it if you disagree)
- **R10** AI-drafted description (decided by default, see Approved decisions; change it if you disagree)
- **R11** logo upload (decided by default, see Approved decisions; change it if you disagree)

### Tasks only a person can do (`[needs-human]`, 1)

- 006-redesign-foundations phase 3 T007: Install the self-hosted fonts. `package.json` is protected during a run: run `npm i @fontsource-variable/space-grotesk @fontsource/jetbrains-mono @fon

### Phases parked by the driver (13)

- 003-php-deprecation-cleanup phase 3: open decision at 003 Phase 3: User Story 1 — machine clients receive a parseable body (Priority: P1)
- 003-php-deprecation-cleanup phase 4: open decision at 003 Phase 4: User Story 2 — clean page with every deprecation still on record (Priority: P1)
- 003-php-deprecation-cleanup phase 6: blocker at 003 Phase 6
- 005-automatic-language-translation phase 3: open decision at 005 Phase 3: User Story 1 — Interface switches language instantly (Priority: P1)
- 005-automatic-language-translation phase 5: blocker at 005 Phase 5
- 005-automatic-language-translation phase 6: blocker at 005 Phase 6: User Story 4 — Emails arrive in the recipient's language (Priority: P3)
- 005-automatic-language-translation phase 7: decision at 005 Phase 7: Polish & Cross-Cutting
- 006-redesign-foundations phase 3: Phase 3 has a needs-human task
- 012-redesign-vacancy phase 3: blocker at 012 Phase 3: Similar jobs
- 013-redesign-login phase 1: blocker at 013 Phase 1: Layout and form
- 016-redesign-profile phase 2: blocker at 016 Phase 2: Checks
- 020-redesign-vacancy-editor phase 2: blocker at 020 Phase 2: Preview and matching check
- 021-redesign-pipeline phase 2: blocker at 021 Phase 2: List and detail

### Approvals that are always yours

- Merge `hunt/2026-11-26` into `dev` through a pull request. Nothing is ever pushed or merged for you.
- Kept phase branches to inspect, then delete (22): hunt/003-p3, hunt/003-p4, hunt/003-p6, hunt/005-p3, hunt/005-p5, hunt/005-p6, hunt/005-p7, hunt/008-p3, hunt/010-p3, hunt/011-p4, hunt/012-p3, hunt/013-p1, hunt/014-p1, hunt/015-p3, hunt/016-p2, hunt/016-p2-2, hunt/017-p2, hunt/018-p2, hunt/020-p2, hunt/021-p2, hunt/024-p5, hunt/024-p9
- Protected files changed since the baseline lock: none. Re-lock with `run.py lock` only after you reviewed them.

## Specced but not finished (24 tasks)

- 005-automatic-language-translation phase 3 T021: Run `php artisan i18n:fill --locale=ro,ru` for P1 keys + Laravel PHP groups; review and commit `lang/` diff; `i18n:check` green (FR-411/413, SC-401).
- 005-automatic-language-translation phase 5 T038: Run `i18n:fill` for P2 keys; review and commit `lang/` diff; `i18n:check` green (FR-411/414, SC-409).
- 005-automatic-language-translation phase 6 T043: Run `i18n:fill` for email keys; review and commit; `i18n:check` green (FR-411).
- 005-automatic-language-translation phase 7 T044: axe sweep of P1 surfaces in ro and ru; fix violations (NFR-401, SC-407, WCAG 2.2 AA).
- 005-automatic-language-translation phase 7 T045: Lighthouse mobile on `/jobs` and a vacancy in ro; measure `translations` prop size ≤ 30 KB (NFR-400, SC-408).
- 005-automatic-language-translation phase 7 T048: Run quickstart.md verification (steps 1–11) end-to-end.
- 003-php-deprecation-cleanup phase 3 T007: Reconnect the `application-mcp` server against `http://127.0.0.1:8000/` and record the before and after in regression.md finding 6 (SC-202).
- 003-php-deprecation-cleanup phase 4 T012: Verify each deprecation raised during that request appears in the application log for it, with message and origin intact (FR-222, SC-203).
- 003-php-deprecation-cleanup phase 6 T017: Verify nothing under `vendor/` was modified: reinstall dependencies from the lock
- 003-php-deprecation-cleanup phase 6 T018: Verify the application boots and serves a page on the 8.5.x runtime with the
- 003-php-deprecation-cleanup phase 6 T019: Accessibility pass across the public pages: the document starts at
- 003-php-deprecation-cleanup phase 6 T020: Performance pass (Lighthouse CI): confirm the removed bytes and restored
- 003-php-deprecation-cleanup phase 6 T021: SEO pass: confirm crawlers receive a standards-mode document from its first byte and
- 003-php-deprecation-cleanup phase 6 T022: Sweep every route class — an HTML page, a structured payload, and the `/up` health
- 003-php-deprecation-cleanup phase 6 T023: Run quickstart.md verification (steps 1–8) end-to-end.
- 024-redesign-fidelity phase 9 T009: Compare resources/js/pages/candidate/profile.tsx with the board source `docs/design-reference/boards/Profile.dc.html`. Fix every difference in copy, s
- 024-redesign-fidelity phase 10 T010: Compare resources/js/pages/candidate/applications.tsx with the board source `docs/design-reference/boards/Applications.dc.html`. Fix every difference 
- 024-redesign-fidelity phase 11 T011: Compare resources/js/pages/settings/ with the board source `docs/design-reference/boards/Account.dc.html`. Fix every difference in copy, structure, or
- 024-redesign-fidelity phase 12 T012: Compare resources/js/pages/employer/vacancies/ with the board source `docs/design-reference/boards/EmployerVacancies.dc.html`. Fix every difference in
- 024-redesign-fidelity phase 13 T013: Compare resources/js/pages/employer/vacancies/form.tsx with the board source `docs/design-reference/boards/VacancyEditor.dc.html`. Fix every differenc
- 024-redesign-fidelity phase 14 T014: Compare resources/js/pages/hr/ with the board source `docs/design-reference/boards/Pipeline.dc.html`. Fix every difference in copy, structure, order, 
- 024-redesign-fidelity phase 15 T015: Compare resources/js/pages/employer/company.tsx with the board source `docs/design-reference/boards/Company.dc.html`. Fix every difference in copy, st
- 024-redesign-fidelity phase 16 T016: Compare resources/js/pages/employer/templates.tsx with the board source `docs/design-reference/boards/Templates.dc.html`. Fix every difference in copy
- 024-redesign-fidelity phase 17 T017: Run `npm run types`, `npx eslint .`, `npm run build`, `npm test` and `composer test`; fix anything the slice introduced.

## Not specced yet (hand-maintained; the driver keeps this part)

Work that is wanted or implied but has no spec folder, or that the specs deliberately left out. Add a line
here when you find a gap; turn a line into a slice with `/hunt-add`.

- **AI matching model (D1 to D7):** the AI matcher, resume parsing, embeddings and vector search are stubs or
  planned. `FallbackMatcher` is the only matcher. No spec exists until D1 (provider), D2 (model per task),
  D3 (embeddings), D4 (vector database), D5 (what the model sees), D6 (budget) and D7 (threshold) are decided.
- **Visual verification:** no visual-compare runner, no board images exported to `docs/design-reference/`,
  no automated accessibility check. The design lint is static only. Page cards' visual criteria are manual.
- **Component tests:** the vitest config is protected and lists test files explicitly with no DOM, so
  rendered components are untested.
- **Mobile boards:** the canvas has desktop boards only.
- **Translation catalogue per page:** the budget was raised to 40 KB instead of scoping the shared catalogue
  per page (the proper fix). The ro and ru catalogues still wait on the provider key (D8).
- **Dropped by decision, would need a spec if wanted:** benefits field on vacancies, saved jobs, the role choice
  at sign-up and employer onboarding, the notifications bell, resume upload on the profile and an HR resume
  download route, the description toolbar, the AI-drafted description.
- **Fonts:** self-hosted fonts (R1) need `npm i`; the Google Fonts import is still used.
- **Spec 002 archive:** deferred; `spec-add` and several conventions cite its path.
