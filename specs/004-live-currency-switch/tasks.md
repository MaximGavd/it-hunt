# Tasks: Live Currency Switch (Talent)

**Input**: Design documents from `specs/004-live-currency-switch/`
**Prerequisites**: plan.md, spec.md (+ Clarifications 2026-10-18), research.md, data-model.md, contracts/
**Tests**: Included — constitution Quality Gates make perf/a11y/security/AI/tests mandatory.
**Depends on 002**: reuses `SalaryFormatter`, `CurrencyConverter`, and vacancy salary fields; defers 002
T022/T025 profile currency and audit endpoint. Where 002 T003/T011 deliver rate infrastructure, note
rather than duplicate.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: parallelizable (different files, no dependency)
- **[Story]**: US1–US4 per spec; FND = foundational; POL = polish/cross-cutting
- Paths: `app/`, `database/migrations/`, `resources/js/`, `routes/`, `config/`, `tests/`

---

## Phase 1: Setup

- [X] T001 [P] `config/currency.php` (supported MDL/EUR/USD, cache TTL, provider class) if not already
  from 002 T003.
- [X] T002 [P] Vitest config entry for `resources/js/lib/salary-format.test.ts` (or colocated test).

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ No user story work begins until this phase is complete.**

- [X] T003 [FND] Migration + model: `exchange_rates` per data-model.md (FR-311).
- [X] T004 [FND] [P] `RateProvider` + `RefreshExchangeRates` scheduled job writing `exchange_rates`
  (FR-113 from 002, FR-311).
- [X] T005 [FND] Share `exchangeRates` snapshot via `AppServiceProvider` Inertia share (FR-311, FR-313).
- [X] T006 [FND] Extend `Candidate\SearchController` / `SemanticSearch` mapping to emit `salary.original`
  blocks on each job result (FR-310).
- [X] T007 [FND] Extend `Candidate\VacancyController` show props to emit `salary.original` (FR-310).

**Checkpoint**: Foundation ready — user stories can proceed.

---

## Phase 3: User Story 1 — Instant vacancy salary refresh (Priority: P1)

**Goal**: Talent change display currency and every visible vacancy salary on the page updates without
reload.
**Independent Test**: Multi-currency search → toggle footer currency → all card salaries change, scroll
kept.
**Checkpoint**: Live switch works on job search.

- [X] T008 [P] [US1] Feature test: POST `/settings/popup` currency with Inertia preserves state;
  subsequent prop includes new `settings.currency` (`tests/Feature/LiveCurrencySwitchTest.php`, FR-302).
- [X] T009 [P] [US1] Manual/browser checklist encoded in test stub or Dusk optional: search salaries
  react to currency (`tests/Feature/LiveCurrencySwitchTest.php`, SC-300).
- [X] T010 [US1] `useDisplaySalary` hook reading `settings`, `exchangeRates`, and `salary.original`
  (FR-320, FR-300).
- [X] T011 [P] [US1] Wire `resources/js/pages/search.tsx` to hook/component; remove static
  `salaryLabel()` (FR-301, FR-300).
- [X] T012 [US1] Confirm footer/settings POST keeps `preserveScroll` + `preserveState` (FR-303).

**Checkpoint**: Search page live currency switch demoable.

---

## Phase 4: User Story 2 — Rounding parity with server (Priority: P1)

**Goal**: Client formatter matches PHP 25/50 rule and range handling.
**Independent Test**: Vitest six vectors + range cases pass.
**Checkpoint**: TS and PHP rounding aligned.

- [X] T013 [P] [US2] Vitest: six SC-302 vectors on `salary-format.ts` (`resources/js/lib/salary-format.test.ts`, SC-302).
- [X] T014 [P] [US2] Vitest: range order and collapse (`salary-format.test.ts`, SC-303, FR-321).
- [X] T015 [US2] Implement `resources/js/lib/salary-format.ts` mirroring `SalaryFormatter` (FR-321,
  NFR-301).

**Checkpoint**: Formatter locked by tests.

---

## Phase 5: User Story 3 — Transparent vacancy detail (Priority: P2)

**Goal**: Detail page shows converted primary, original secondary, disclaimer; all update live.
**Independent Test**: MDL vacancy, toggle EUR → USD without reload.
**Checkpoint**: Vacancy detail salary UX complete.

- [X] T016 [P] [US3] `VacancySalary` component: primary converted, secondary original, disclaimer
  (FR-322).
- [X] T017 [US3] Wire `resources/js/pages/vacancy.tsx` through `VacancySalary` + hook (FR-301, SC-301).

**Checkpoint**: Vacancy detail live switch with transparency.

---

## Phase 6: User Story 4 — Missing rate fallback (Priority: P2)

**Goal**: Unavailable pairs show originals only with clear note.
**Independent Test**: Seed missing pair → no fabricated conversion.
**Checkpoint**: Safe degradation.

- [X] T018 [P] [US4] Vitest: `conversion_unavailable` path in hook (`salary-format.test.ts` or hook
  test, SC-306, FR-323).
- [X] T019 [US4] `VacancySalary` unavailable UI copy and styling (FR-323, SC-306).

**Checkpoint**: Rate gaps handled.

---

## Phase 7: Polish & Cross-Cutting

- [X] T020 [P] [POL] Export `VacancySalary` for future wishlist/recommendation pages (FR-301, SC-305).
- [X] T021 [POL] [P] Live region / a11y association for bulk salary updates on search (NFR-302, WCAG 2.2 AA).
- [X] T022 [POL] [P] Performance spot-check: 50-row search currency toggle under INP budget (NFR-300).
- [X] T023 [POL] Run quickstart.md verification (steps 1–7) end-to-end.

---

## Dependencies & Execution Order

- **Setup (Phase 1) → Foundational (Phase 2)** before any user story.
- **US2 formatter (Phase 4)** should land before or with US1/US3 UI that calls it — implement T015
  before T010 if hook depends on formatter.
- **P1 stories** US1 + US2 → demo search live switch with correct rounding.
- **P2 stories** US3 + US4 → detail transparency and edge cases.
- **Polish (Phase 7)** after P1/P2.

### Parallel Opportunities

- T001/T002 in Setup; T004/T013/T014 parallel after T015 exists; T016/T018 parallel.

## Implementation Strategy

1. Setup + Foundational → rates in DB and props on wire.
2. US2 formatter tests + implementation → US1 search wiring → demo list live switch.
3. US3 vacancy detail → US4 unavailable path.
4. Polish: shared component export, a11y, perf, quickstart.
