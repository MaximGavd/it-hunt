# Tasks: Vacancy Page (Talent & HR)

**Input**: Design documents from `specs/002-vacancy-page/`
**Prerequisites**: plan.md, spec.md (+ Clarifications 2026-07-14), research.md, data-model.md, contracts/
**Tests**: Included — constitution Quality Gates make perf/a11y/security/AI/tests mandatory.
**Depends on 001**: reuses the 001 foundation (schema, auth/roles, embeddings/matching, SSR/SEO).
Where 001 tasks already deliver a prerequisite, it is noted rather than duplicated.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: parallelizable (different files, no dependency)
- **[Story]**: US1–US8 per spec; FND = foundational; POL = polish/cross-cutting
- Paths: `app/`, `database/migrations/`, `resources/js/`, `routes/`, `config/`, `tests/`

---

## Phase 1: Setup

- [X] T001 [P] Add brand tokens to `resources/css/app.css` (`:root` + `.dark`): `--brand-400/500/600`,
  `--brand-foreground`, `--gradient-cta`(+hover), `--brand-subtle`, `--shadow-cta`, motion + glass
  tokens; expose via `@theme` (`--color-brand`) — per docs/design-system/tokens.md.
- [X] T002 [P] Add the `cta` button variant to `resources/js/components/ui/button.tsx` (gradient, pill,
  hover-lift, states) — per docs/design-system/components.md.
- [ ] T003 [P] `config/currency.php` (rate provider, cache TTL, supported MDL/EUR/USD) and
  `config/services.php` Google/LinkedIn OAuth entries; `.env.example` keys added.
- [ ] T004 [P] Install Laravel Socialite; register Google + LinkedIn providers.
- [ ] T005 [P] Enable the scheduler (`schedule:work`/cron) and confirm queue workers for jobs.
- [ ] T006 [P] Add toast (Sonner-style) + command-search primitives to `components/ui` (gaps identified
  in design system).

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ No user story work begins until this phase is complete.**

- [ ] T007 [FND] Migration: extend `candidate_profiles` (`preferred_currency`, `preferred_titles`,
  `explicit_preferences`) and `vacancies` (salary fields, `salary_period`, `salary_is_range`, extended
  `status`, `match_score_weights`, `auto_reject_enabled` default false) per data-model.md.
- [ ] T008 [FND] Migration: extend `applications` (`eligibility_group`, `missing_mandatory`, extended
  `status` enum). Reuse 001 `application_notes` for recruiter notes.
- [ ] T009 [FND] Migrations + models: `exchange_rates`, `vacancy_filters`, `wishlist_items`,
  `salary_proposals`, `decline_notifications`, `social_accounts`, `cv_access_logs` (+ indexes/uniques).
- [X] T010 [FND] [P] `SalaryFormatter` service (SINGLE source of the 25/50 rounding rule) +
  `CurrencyConverter` in `app/Services/Salary/`.
- [ ] T011 [FND] [P] `RateProvider` interface + provider adapter + `RefreshExchangeRates` scheduled job
  writing `exchange_rates` (cached).
- [ ] T012 [FND] [P] Extend `AiMatchingService` with `FilterSuggester` and grounded
  `MatchExplanationBuilder`; add global-default + per-vacancy weight resolver; keep deterministic fallback.
- [ ] T013 [FND] [P] Authorization policies: CV access (log via `cv_access_logs`), wishlist privacy,
  vacancy management; RBAC per role (extends 001).
- [ ] T014 [FND] [P] Apply design-system baseline: theme tokens wired, `cta`/toast/search components
  available to feature pages.

**Checkpoint**: Foundation ready — user stories can proceed.

---

## Phase 3: User Story 1 — "For You" recommendation + match explanation (Priority: P1)

**Goal**: Logged-in Talent see a confidence-gated "For You" badge and a grounded explanation.
**Independent Test**: Seeded matching profile → badge shows only above threshold; explanation lists only real facts.

- [ ] T015 [P] [US1] Feature test: badge appears only above confidence threshold; hidden for weak match (`tests/Feature/ForYouBadgeTest.php`).
- [ ] T016 [P] [US1] Feature test: explanation lists only real profile∩vacancy facts, no hallucinated skills (`tests/Feature/MatchExplanationTest.php`, SC-101).
- [ ] T017 [US1] `Recommendation` service (vacancy↔profile similarity via 001 embeddings) + configurable confidence threshold (FR-100/101).
- [ ] T018 [US1] `MatchExplanationBuilder` output wired to vacancy page props; async load (non-blocking, NFR-100).
- [ ] T019 [P] [US1] Vacancy page UI (`resources/js/pages/vacancy.tsx`): "For You" badge + explanation panel (login-gated), SSR shell + async explanation.

**Checkpoint**: Personalized, explainable vacancy view live for logged-in Talent.

---

## Phase 4: User Story 2 — Salary in preferred currency (Priority: P1)

**Goal**: Salaries convert to the Talent's currency with audited rounding; originals immutable.
**Independent Test**: MDL vacancy shown in EUR with rounded value + original + disclaimer; stored rate/timestamp retrievable.

- [X] T020 [P] [US2] Unit test: rounding suite covering all six spec examples + boundaries (`tests/Unit/SalaryFormatterTest.php`, SC-102).
- [ ] T021 [P] [US2] Feature test: range conversion preserves order, collapses equal bounds, stores rate+timestamp (`tests/Feature/SalaryConversionTest.php`, SC-103/104).
- [ ] T022 [US2] `PUT /profile/currency` controller + `preferred_currency` persistence (FR-110).
- [ ] T023 [US2] Server-side salary block builder (convert at latest rate, round via `SalaryFormatter`, attach original + rate + disclaimer) feeding vacancy/card props (FR-111/112/115/116).
- [ ] T024 [P] [US2] `SalaryDisplay` component (`resources/js/components/salary-display.tsx`): converted value, original secondary, approximate note, rate-unavailable fallback.
- [ ] T025 [US2] Salary audit endpoint `GET /internal/salary/audit/{vacancy}` (FR-117).

**Checkpoint**: Multi-currency salary display correct and auditable.

---

## Phase 5: User Story 3 — HR automated filters (AI-suggested, HR-approved) (Priority: P1)

**Goal**: HR define typed filters; AI suggests; publish blocked until AI filters approved.
**Independent Test**: Suggest filters from a description; publish blocked with an unapproved AI filter.

- [ ] T026 [P] [US3] Feature test: publish blocked (409) while any AI filter unapproved (`tests/Feature/FilterApprovalGateTest.php`, SC-107).
- [ ] T027 [P] [US3] Feature test: mandatory-miss lowers eligibility; optional-miss does not block (`tests/Feature/FilterEligibilityTest.php`, FR-144).
- [ ] T028 [US3] `POST .../filters/suggest` via `FilterSuggester` (typed, `source=ai`, graceful empty on AI-off) (FR-143).
- [ ] T029 [US3] `PUT .../filters` (set/edit/approve; records `approved_by/at`) + publish gate on unapproved AI filters.
- [ ] T030 [P] [US3] Filter editor UI (`resources/js/pages/employer/vacancy/filters.tsx`): suggestion chips (accept all/individual/edit/remove), custom filters, type selector.

**Checkpoint**: Filters drive eligibility; HR approval enforced.

---

## Phase 6: User Story 4 — Ranked, scored, grouped applicants (Priority: P2)

**Goal**: HR review applicants with 0–100 scores/bands, eligibility groups, explanations; no auto-reject by default.
**Independent Test**: Mixed applicants show correct bands, default sort by score, grouping; non-matching remain reviewable.

- [ ] T031 [P] [US4] Feature test: score band boundaries 39/40, 54/55, 69/70, 79/80, 89/90 (`tests/Feature/MatchScoreBandsTest.php`, SC-109).
- [ ] T032 [P] [US4] Feature test: failing-mandatory candidates grouped, not auto-rejected unless `auto_reject_enabled` (`tests/Feature/EligibilityGroupingTest.php`, SC-108).
- [ ] T033 [US4] `ScoreApplicant` job: compute score (global default + per-vacancy weights), band, grounded factors; set `eligibility_group`/`missing_mandatory` (FR-140/151).
- [ ] T034 [US4] `Employer/ApplicantController` `GET .../applicants` (filter by group, sort per FR-154) + score explanation endpoint; CV open writes `cv_access_logs`.
- [ ] T035 [P] [US4] Applicant dashboard UI (`resources/js/pages/employer/vacancy/applicants.tsx`): `ApplicantTable` (sortable, `aria-sort`), group filters, score badge, factor breakdown, virtualized/paginated.

**Checkpoint**: HR screening with explainable, grouped ranking.

---

## Phase 7: User Story 5 — Wishlist + HR count analytics (Priority: P2)

**Goal**: Talent save/manage vacancies; HR see count-only "Saved by N".
**Independent Test**: Save from card + detail (idempotent); wishlist page manages items; HR sees count, no identities.

- [ ] T036 [P] [US5] Feature test: save idempotent + reflects state ≤1s (`tests/Feature/WishlistToggleTest.php`, SC-105).
- [ ] T037 [P] [US5] Feature test: HR wishlist count exposes no identities (`tests/Feature/WishlistPrivacyTest.php`, SC-106).
- [ ] T038 [US5] `POST/DELETE /wishlist/{vacancy}` (idempotent) + `GET /wishlist` page controller (sort/filter/remove/apply) (FR-120/121).
- [ ] T039 [US5] `GET .../wishlist-count` (COUNT only, privacy-enforced at query layer) (FR-122).
- [ ] T040 [P] [US5] `WishlistButton` component (save/saved/loading/error, keyboard+touch) on cards/detail/search/recs.
- [ ] T041 [P] [US5] Wishlist page UI (`resources/js/pages/candidate/wishlist.tsx`): sort options, filters, expired/status/salary-update display.

**Checkpoint**: Wishlist + privacy-preserving HR count.

---

## Phase 8: User Story 8 — Social & email auth + role selection (Priority: P2)

**Goal**: Google/LinkedIn/email auth (OAuth2/OIDC); first social login picks role; LinkedIn login-only.
**Independent Test**: Google sign-in as new user → pick "looking for a job" → Talent account; no social password stored; no LinkedIn import.

- [ ] T042 [P] [US8] Feature test: social login creates account, stores no password; LinkedIn imports nothing (`tests/Feature/SocialAuthTest.php`, SC-111).
- [ ] T043 [US8] `SocialAuthController` (`/auth/{provider}/redirect|callback`) via Socialite; `social_accounts` link/unlink; email-collision linking (FR-170/172).
- [ ] T044 [US8] `RoleSelectionController` `POST /auth/role` (Talent/HR), routing HR into verification (FR-171).
- [ ] T045 [P] [US8] Auth UI: provider buttons + `resources/js/pages/auth/role-select.tsx`, minimal auth JS (perf).

**Checkpoint**: Multi-provider auth with role onboarding.

---

## Phase 9: User Story 6 — Talent salary proposal (Priority: P3)

**Goal**: Talent propose salary; classified vs range; HR sees it.
**Independent Test**: Above-range proposal → "above" status + non-blocking warning; HR sees proposal.

- [ ] T046 [P] [US6] Feature test: range classification (within/below/above/none) + submit allowed when outside (`tests/Feature/SalaryProposalTest.php`).
- [ ] T047 [US6] `SalaryProposalController` (during/pre-application) + `range_status` computation; guest-safe (FR-130/131).
- [ ] T048 [P] [US6] Proposal UI in apply flow + HR applicant view shows proposal (FR-132).

**Checkpoint**: Salary proposals captured and surfaced.

---

## Phase 10: User Story 7 — One-click decline + delayed notification (Priority: P3)

**Goal**: One-click decline with confirmation; notification next-day 10:00 Talent-local, respectful wording.
**Independent Test**: Decline → notification queued for next-day 10:00 local with approved wording.

- [ ] T049 [P] [US7] Feature test: decline schedules next-day 10:00 Talent-local, approved wording, no disallowed phrasing (`tests/Feature/DeclineNotificationTest.php`, SC-110).
- [ ] T050 [US7] `Employer/DeclineController` `POST .../decline` (reason, preview/edit message) → sets status, creates `decline_notifications` with `scheduled_send_at` (FR-155/156).
- [ ] T051 [US7] `SendDueDeclineNotifications` scheduled sweep (in-app/email/optional push) of due rows.
- [ ] T052 [P] [US7] `DeclineDialog` component (confirm, reason select, message preview/edit, cancel; not X-only).

**Checkpoint**: Respectful, delayed decline flow.

---

## Phase 11: Polish & Cross-Cutting

- [ ] T053 [POL] HR vacancy analytics `GET .../analytics` (views/visitors/wishlist/applications/qualified/
  interviews/declines/avg score/avg salary/conversion/timings), no private data (FR-160); lazy-loaded.
- [ ] T054 [POL] [P] Accessibility pass (axe zero-violation gate) across vacancy page, wishlist, filter
  editor, applicant table, modals, auth; keyboard + screen-reader audit (NFR-101, WCAG 2.2 AA).
- [ ] T055 [POL] [P] Performance pass (Lighthouse CI): public vacancy page LCP < 2.0s; async AI
  explanations; lazy analytics; virtualized tables; no CLS (NFR-100, SC-112).
- [ ] T056 [POL] GDPR: deletion cascades to embeddings, wishlist, proposals, AI-derived data;
  data export (FR-174).
- [ ] T057 [POL] [P] CV access logging verified end-to-end + employer extra-verification enforced (FR-173).
- [ ] T058 [POL] AI degradation E2E: disable AI → filter suggestions empty, search/scoring fall back,
  browse/apply still work (FR-143/NFR-103).
- [ ] T059 [POL] Design-system conformance sweep: motion 150–300ms & reduced-motion, glass only where
  specified, red used only for primary CTAs (docs/design-system).
- [ ] T060 [POL] Run quickstart.md verification (steps 1–10) end-to-end.

---

## Dependencies & Execution Order

- **Setup (P1) → Foundational (P2)** blocks all stories.
- **P1 stories**: US1, US2, US3 — the vacancy-page MVP; buildable in parallel after Foundational
  (US2 needs `SalaryFormatter` T010; US1 needs 001 embeddings; US3 needs `FilterSuggester` T012).
- **P2 stories**: US4 (needs US3 filters + scoring), US5 (wishlist), US8 (auth — extends 001 Fortify).
- **P3 stories**: US6 (proposal), US7 (decline + scheduler).
- **Polish (P11)**: analytics/a11y/perf/GDPR gates validated continuously, finalized here.

### Parallel Opportunities
- All `[P]` Setup/Foundational tasks run in parallel.
- After Foundational: US1/US2/US3 tracks proceed in parallel; within a story, migrations → services →
  endpoints → UI, with `[P]` tests/UI concurrent.

## Implementation Strategy
1. Setup + Foundational.
2. US1 + US2 + US3 (P1) → validate → demo (personalized, multi-currency vacancy page with HR filters).
3. US4, US5, US8 (P2) → each independently testable.
4. US6, US7 (P3).
5. Polish gates (analytics/a11y/perf/GDPR/AI-fallback/design-conformance) enforced throughout.
