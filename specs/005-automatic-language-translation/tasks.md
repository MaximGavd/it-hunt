# Tasks: Automatic Language Translation (Talent & HR)

**Input**: Design documents from `specs/005-automatic-language-translation/`
**Prerequisites**: plan.md, spec.md (+ Clarifications 2026-11-16), research.md, data-model.md, contracts/
**Tests**: Included — constitution Quality Gates make perf/a11y/security/AI/tests mandatory.
**Depends on 004**: reuses the 004 foundation (shared `settings` prop, `POST /settings/popup` with
`preserveScroll`/`preserveState`, footer and Settings popup selectors) and 001's schema, roles and
`config/ai.php` fallback convention. Where 004 or the header-footer work already delivers a
prerequisite, it is noted rather than duplicated.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: parallelizable (different files, no dependency)
- **[Story]**: US1–US4 per spec; FND = foundational; POL = polish/cross-cutting
- Paths: `app/`, `database/migrations/`, `resources/js/`, `routes/`, `config/`, `tests/`, `lang/`

---

## Phase 1: Setup

- [X] T001 [P] `config/translation.php` (`driver` default `null`, `model`, `timeout`, `max_chars`
  20000, `per_client_per_minute` 30, `daily_char_budget` 200000, `glossary`) + `.env.example` keys.
- [X] T002 [P] Publish Laravel lang groups (`php artisan lang:publish`) → `lang/en/{auth,passwords,
  validation,pagination}.php`; create empty `lang/ro.json`, `lang/ru.json`, `lang/en.json`.
- [X] T003 [P] Vitest entry for `resources/js/lib/i18n.test.ts` (Vitest already in `package.json`).

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ No user story work begins until this phase is complete.**

- [X] T004 [FND] Migrations: `content_translations`; `users.locale`; `applications.locale` per
  data-model.md (+ unique/indexes; reversible).
- [X] T005 [FND] [P] `TranslationProvider` interface + `NullTranslationProvider` in
  `app/Services/Translation/`, bound from `config/translation.php` in `AppServiceProvider` (NFR-403).
- [X] T006 [FND] [P] `Glossary` + `TextMasker` (emails, phones, URLs → `⟦n⟧` tokens and back) with unit
  tests (FR-415, FR-431).
- [X] T007 [FND] `SetLocale` middleware (session → cookie → `en`, `App::setLocale`) appended to the web
  group; `resources/views/app.blade.php` `<html lang>` already reads `app()->getLocale()` (FR-402/403).
- [X] T008 [FND] Share `locale` + active-language `translations` in `HandleInertiaRequests` (FR-410,
  NFR-400).
- [X] T009 [FND] [P] `resources/js/lib/i18n.ts` — `t()` / `useT()` with English fallback and `:name`
  interpolation + Vitest cases for missing key, placeholder, unreplaced placeholder (FR-404).
- [X] T010 [FND] `i18n:check` command (key extraction from `resources/js` + `app`, diff vs ro/ru) +
  `tests/Feature/I18nCatalogueParityTest.php` (FR-414, SC-401).
- [X] T011 [FND] `i18n:fill` command (missing-only, batching, glossary/placeholder tokens, mismatch
  rejection, sorted write, `--dry-run`) + `tests/Feature/I18nFillTest.php` with a fake provider (FR-411–413,
  FR-415, SC-402).
- [X] T012 [FND] First real provider driver behind `TranslationProvider` (default per research.md §6),
  timeout + exception → unavailable; never the default binding (NFR-402, NFR-403).

**Checkpoint**: Foundation ready — user stories can proceed.

---

## Phase 3: User Story 1 — Interface switches language instantly (Priority: P1)

**Goal**: Every P1 surface re-renders in en/ro/ru on switch without a reload, with server messages localized.
**Independent Test**: `/jobs` scrolled half-way → footer ro → all UI Romanian, `lang="ro"`, URL and scroll unchanged.
**Checkpoint**: Public journey fully switchable.

- [X] T013 [P] [US1] Feature test: `POST /settings/popup` language → next Inertia response has new `locale`, `translations`, and `app()->getLocale()` (`tests/Feature/LanguageSwitchTest.php`, FR-400/402, SC-400).
- [X] T014 [P] [US1] Feature test: failed login and register validation with ro active returns Romanian messages (`tests/Feature/LanguageSwitchTest.php`, FR-405).
- [X] T015 [US1] Wrap all strings in `resources/js/components/app-footer.tsx`, the header and `resources/js/layouts/app/popups-layout/settings.tsx` (incl. language/currency labels from `resources/js/lib/settings-options.ts`) with `t()` (FR-401).
- [X] T016 [P] [US1] Wrap strings in `resources/js/pages/home.tsx` and `resources/js/layouts/app/app-home-content.tsx` with `t()` (FR-401).
- [X] T017 [P] [US1] Wrap strings in `resources/js/pages/search.tsx` (filters, sort, empty states, result-card labels, pagination) with `t()` (FR-401).
- [X] T018 [P] [US1] Wrap strings in `resources/js/pages/vacancy.tsx` (labels, apply flow, salary disclaimer from 004) with `t()` (FR-401).
- [X] T019 [P] [US1] Wrap strings in `resources/js/pages/auth/*.tsx` with `t()` (FR-401).
- [X] T020 [US1] Layout effect syncing `document.documentElement.lang` and an `Intl`-based date/number formatter keyed on `locale` (FR-403).
- [ ] T021 [US1] Run `php artisan i18n:fill --locale=ro,ru` for P1 keys + Laravel PHP groups; review and commit `lang/` diff; `i18n:check` green (FR-411/413, SC-401).

**Checkpoint**: Public interface live-switches in three languages.

---

## Phase 4: User Story 2 — Vacancy content is translated automatically (Priority: P1)

**Goal**: Vacancy titles/descriptions shown in the active language, labeled, toggleable, cached, never blocking first paint.
**Independent Test**: Romanian-seeded vacancy, English active → original at first paint, labeled translation after, reload = 0 provider calls.
**Checkpoint**: Content translation with safe fallback.

- [X] T022 [P] [US2] `ContentTranslation` model + morph relations on `Vacancy` and `Company`; `forceDeleted` hook deletes rows (FR-433).
- [X] T023 [P] [US2] Unit tests for `ContentTranslator`: hit, stale hash, same-language row, null driver, timeout, over-size, per-client limit, daily budget (`tests/Unit/ContentTranslatorTest.php`, FR-423–425, FR-432, SC-404/405).
- [X] T024 [US2] `ContentTranslator` (`lookup()`, `translateMissing()`): allow-list, size limit, `RateLimiter`, daily budget, masking, store with `source_hash`/`source_locale` (FR-423/424, FR-430–432).
- [X] T025 [US2] Provider prompt/request shape preserving paragraphs, lists and glossary terms; fixture test on a multi-paragraph description (FR-426).
- [X] T026 [US2] `Candidate\VacancyController@show`: `translated` hits inline + deferred `contentTranslations`; editors untouched (`contracts/content-translation.md`, FR-420/422/427).
- [X] T027 [US2] `Candidate\SearchController`: per-card `translated.title` hits + one batched deferred prop for misses (FR-420, FR-432).
- [X] T028 [P] [US2] `resources/js/components/translated-text.tsx`: label with source language, `aria-pressed` toggle, `lang` on original, polite live region, "Translation unavailable" note, reserved space to keep CLS (FR-421, FR-425, NFR-401).
- [X] T029 [US2] Wire `TranslatedText` into `resources/js/pages/vacancy.tsx` and `resources/js/pages/search.tsx`; discard deferred payloads whose `locale` is stale (FR-421/422).
- [X] T030 [P] [US2] Privacy feature test capturing fake-provider payloads: no Talent data, identifiers, emails or phones; contacts restored verbatim (`tests/Feature/TranslationPrivacyTest.php`, FR-430/431, SC-406).
- [X] T031 [P] [US2] Feature test: JobPosting JSON-LD and meta on a vacancy viewed in ro still use original fields (FR-427).
- [X] T032 [US2] Seed vacancies written in en, ro and ru in `database/seeders` for quickstart steps 4–6 (SC-403).

**Checkpoint**: Public vacancy content readable in every language, degrading to originals.

---

## Phase 5: User Story 3 — Signed-in areas follow the language (Priority: P2)

**Goal**: Talent and HR/Employer dashboards switch language; user-entered values never change.
**Independent Test**: HR with ru active submits empty vacancy form → Russian labels and errors; editor text original.
**Checkpoint**: Whole app translated.

- [X] T033 [P] [US3] Wrap strings in `resources/js/pages/candidate/profile.tsx` and `resources/js/pages/candidate/applications.tsx` with `t()` (FR-440).
- [X] T034 [P] [US3] Wrap strings in `resources/js/pages/dashboard.tsx`, `resources/js/pages/settings/*.tsx` and the dashboard sidebar/layouts with `t()` (FR-441).
- [X] T035 [P] [US3] Wrap strings in `resources/js/pages/employer/**/*.tsx` and `resources/js/pages/hr/pipeline.tsx` (stage names, filters, actions) with `t()` (FR-441).
- [X] T036 [US3] Localize controller flash messages and status/enum labels via `__()`; leave skills, names, notes, templates and vacancy fields as stored (FR-405, FR-442).
- [X] T037 [P] [US3] Feature test: vacancy edit form props contain original title/description with ru active and a stored ro translation (FR-427, SC-409).
- [ ] T038 [US3] Run `i18n:fill` for P2 keys; review and commit `lang/` diff; `i18n:check` green (FR-411/414, SC-409).

**Checkpoint**: Signed-in surfaces live-switch.

---

## Phase 6: User Story 4 — Emails arrive in the recipient's language (Priority: P3)

**Goal**: Notifications use the signed-in user's stored language or the guest's apply-time language.
**Independent Test**: Talent → ro → stage change email Romanian; guest applied in ru → stage change email Russian.
**Checkpoint**: Outbound email localized.

- [X] T039 [US4] `SettingsController@popup` writes `users.locale` when authenticated; `User` implements `HasLocalePreference` (FR-450).
- [X] T040 [US4] Guest and registered apply in `app/Http/Controllers/Candidate/ApplicationController.php` store `applications.locale` from `App::getLocale()` (FR-451).
- [X] T041 [US4] Guest notifications sent with `->locale($application->locale ?? 'en')`; mail templates and subjects use `__()` (FR-451/452).
- [X] T042 [P] [US4] Feature test with `Notification::fake()`: signed-in ro, guest ru, null → en (`tests/Feature/NotificationLocaleTest.php`, SC-410).
- [ ] T043 [US4] Run `i18n:fill` for email keys; review and commit; `i18n:check` green (FR-411).

**Checkpoint**: Emails follow recipient language.

---

## Phase 7: Polish & Cross-Cutting

- [ ] T044 [P] [POL] axe sweep of P1 surfaces in ro and ru; fix violations (NFR-401, SC-407, WCAG 2.2 AA).
- [ ] T045 [P] [POL] Lighthouse mobile on `/jobs` and a vacancy in ro; measure `translations` prop size ≤ 30 KB (NFR-400, SC-408).
- [X] T046 [P] [POL] Add the translation provider as a processor in the privacy documentation before any real driver is enabled in production (NFR-402).
- [X] T047 [POL] Design-system conformance for the label/toggle/note (tokens, hover, motion per docs/design-system/design-rules.md) and longer ro/ru labels in footer chips and header without overflow (FR-401).
- [ ] T048 [POL] Run quickstart.md verification (steps 1–11) end-to-end.

---

## Dependencies & Execution Order

- **Setup (Phase 1) → Foundational (Phase 2)** before any user story.
- **US1 (Phase 3)** before US3: US3 reuses the wrapped header/footer and the fill workflow.
- **US2 (Phase 4)** depends only on Foundational (T005, T006, T012) and can run in parallel with US1.
- **US4 (Phase 6)** needs T004 (`locale` columns) and US1's `SetLocale`.
- **Polish (Phase 7)** after the stories it measures.

### Parallel Opportunities

- T001–T003 in Setup; T005/T006/T009 in Foundational; T016–T019 page wrapping; T022/T023/T028/T030/T031
  in US2; T033–T035 in US3.

## Implementation Strategy

1. Setup + Foundational → locale resolved server-side, `t()` available, catalogue tooling green.
2. US1 → public pages switch live → demo.
3. US2 → automatic vacancy translation with fallback → demo with a real driver, verify with null driver.
4. US3 → dashboards; US4 → emails.
5. Polish: a11y, performance, privacy documentation, quickstart.
