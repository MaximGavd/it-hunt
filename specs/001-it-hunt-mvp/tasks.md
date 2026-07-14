# Tasks: IT-Hunt MVP — AI-First IT Recruitment Platform

**Input**: Design documents from `specs/001-it-hunt-mvp/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/
**Tests**: Included — the constitution's Quality Gates (perf, a11y, security, AI quality, tests) make
them mandatory for this project.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1–US6 per spec; FND = foundational; POL = polish/cross-cutting

## Path Conventions
Laravel monolith: backend in `app/`, migrations in `database/migrations/`, Inertia/React in
`resources/js/`, routes in `routes/`, tests in `tests/`.

---

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Configure PostgreSQL 16 + `pgvector` for prod/staging; keep SQLite for dev/tests; document
  connection in `.env.example` and `config/database.php`.
- [X] T002 [P] Add `config/ai.php` with provider, model IDs, and `AI_ENABLED` flag (absent keys ⇒ fallback).
- [ ] T003 [P] Add Lighthouse CI, axe, and Playwright to the toolchain; wire npm scripts + CI workflow.
- [ ] T004 [P] Establish role/authorization scaffolding conventions (policies + middleware skeleton).

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ No user story work begins until this phase is complete.**

- [X] T005 [FND] Fix & migrate existing scaffolding: move `app/Service.php`/`app/Company.php` into
  `app/Models`, correct the `services` FK (already patched: `company_id`), reconcile with new schema.
  Standardize public routing on `/jobs` (search + `/jobs/{slug}` detail); redirect legacy `/services`
  → `/jobs` (F1). Canonical entity term = `Vacancy`; user-facing term = "job".
- [X] T006 [FND] Create migrations + models: `users` (role, social login, soft delete),
  `candidate_profiles`, `companies`, `company_members` per data-model.md.
- [X] T007 [FND] Create migrations + models: `vacancies`, `applications` (nullable
  `candidate_profile_id` + guest fields + identity CHECK, per data-model.md), `application_stage_events`,
  `application_notes`, `vacancy_views`, `saved_jobs`, `saved_searches`, `notifications`,
  `response_templates`, `audit_logs`.
- [X] T008 [FND] [P] Add `embedding vector(N)` columns + ANN indexes (hnsw/ivfflat) to `vacancies`
  and `candidate_profiles`, where `N` = `config('ai.embedding_dimension')` (default 1536); no-op
  guard on SQLite.
- [ ] T009 [FND] Auth: Fortify/Sanctum with email verification + social login; seed the four roles.
  *(partial: email/password auth + verification + roles done via starter controllers; social login pending)*
- [X] T010 [FND] [P] Role authorization: policies + `role`/company-membership middleware, route groups.
  *(VacancyPolicy + ApplicationPolicy + `role:` middleware + route groups)*
- [X] T011 [FND] [P] `AiMatchingService` interface + provider adapter + `FallbackMatcher` (deterministic
  keyword/heuristic) in `app/Services/Ai/`; feature-flagged by `AI_ENABLED`.
- [X] T012 [FND] [P] Queue jobs skeleton in `app/Jobs/` (embedding generation, ranking, resume parse).
- [X] T013 [FND] [P] Base layouts + design-system baseline in `resources/js/layouts` &
  `resources/js/components` (extends existing Radix/shadcn; enforces focus/contrast tokens).
- [ ] T014 [FND] [P] Inertia SSR enabled for public routes; SEO helper in `app/Services/Seo/`.
- [ ] T015 [FND] [P] Rate limiting + audit-log writer + structured logging baseline.
  *(partial: `AuditLog::record()` writer done; rate limiting + logging baseline pending)*
- [X] T016 [FND] Demo seeders: companies, vacancies (varied stacks/seniority), candidates, applications.

**Checkpoint**: Foundation ready — user stories can proceed.

---

## Phase 3: User Story 1 — Candidate finds & applies (Priority: P1) 🎯 MVP

**Goal**: Anonymous/registered candidate can semantic-search, filter, view a vacancy, and apply.
**Independent Test**: Seed vacancies → search "React" → related roles ranked → open → apply → employer sees it.

### Tests
- [X] T017 [P] [US1] Feature test: semantic search returns related roles ranked (`tests/Feature/SearchTest.php`).
- [ ] T017a [P] [US1] Benchmark eval (SC-002): versioned fixture of ≥30 query→expected-role pairs;
  *(deferred: requires the real AI/embedding provider — fallback is keyword-based)*
  assert semantic top-5 relevance ≥90% and beats keyword baseline (`tests/Feature/SearchBenchmarkTest.php`).
- [X] T018 [P] [US1] Feature test: registered apply + duplicate-apply blocked (`tests/Feature/ApplyTest.php`).
- [X] T018a [P] [US1] Feature test: guest apply (email+resume, no account) recorded & scored; duplicate
  guest email blocked (FR-007a) (`tests/Feature/GuestApplyTest.php`).
- [ ] T019 [P] [US1] Playwright e2e: search → view → apply on mobile viewport, asserting ≤5 steps and
  *(deferred: Playwright toolchain is T003, not yet installed)*
  ≤2 min completion (SC-001) (`tests/e2e/candidate-apply.spec.ts`).

### Implementation
- [X] T020 [US1] `SemanticSearch` service (pgvector cosine + metadata filters) with keyword fallback in `app/Services/Search/`.
- [X] T021 [US1] `Candidate/SearchController` implementing canonical `GET /jobs` search per
  contracts/search.md (legacy `/services` → `/jobs` redirect handled in T005).
- [X] T022 [P] [US1] Search page + filters UI (`resources/js/pages/search.tsx`), virtualized results, no-result suggestions.
- [X] T023 [P] [US1] Public vacancy page `GET /jobs/{slug}` (`resources/js/pages/vacancy.tsx`), SSR.
  *(page live; SSR itself pending T014)*
- [X] T024 [US1] Apply flow: `POST /vacancies/{vacancy}/apply` controller + form request handling BOTH
  registered and guest (email+resume) applicants (FR-007/FR-007a), min steps, duplicate guard, closed-vacancy guard.
- [X] T024a [P] [US1] Candidate profile create/edit: `Candidate/ProfileController` + profile page
  (`resources/js/pages/candidate/profile.tsx`) covering skills/experience/portfolio (FR-005).
- [X] T025 [P] [US1] Apply UI (`resources/js/pages/apply.tsx`) supporting guest (email+resume) and
  registered paths + confirmation state.
- [X] T026 [US1] Queue job computes `ai_match_score`/`category`/`factors` on new application (profile
  embedding for registered, resume text for guests) with deterministic fallback.

**Checkpoint**: Candidate search+apply works end-to-end — demoable MVP.

---

## Phase 4: User Story 2 — Employer/HR posts vacancy & manages applicants (Priority: P1)

**Goal**: Employer creates company + vacancy; HR sees applicants with scores in a pipeline.
**Independent Test**: Register employer → verify company → publish vacancy → candidate applies → pipeline shows scored applicant.

### Tests
- [X] T027 [P] [US2] Feature test: publish requires verified company (`tests/Feature/VacancyPublishTest.php`).
- [X] T028 [P] [US2] Feature test: pipeline lists applicants with score/category (`tests/Feature/PipelineTest.php`).
- [X] T029 [P] [US2] Feature test: one-click reject sends notification + audit log (`tests/Feature/StageActionTest.php`).

### Implementation
- [X] T030 [P] [US2] `Employer/CompanyController` (create/manage profile) + company verification state.
- [X] T031 [US2] `Employer/VacancyController` CRUD + publish/close per contracts/vacancies.md; embedding job on save.
- [X] T032 [P] [US2] Vacancy create/manage UI (`resources/js/pages/employer/vacancies/*`).
- [X] T033 [US2] `Hr/PipelineController` `GET .../pipeline` per contracts/applications.md.
- [X] T034 [P] [US2] Pipeline UI (`resources/js/pages/hr/pipeline.tsx`) with stage columns/list.
- [X] T035 [US2] `POST /applications/{application}/action` one-click actions + `response_templates` (invite/request/advance/reject).
- [X] T036 [P] [US2] Per-company response template management UI + defaults.
- [X] T037 [US2] Candidate notifications on stage change + status shown in candidate applications list.
- [X] T037a [P] [US2] Applicant notes/internal comments: `application_notes` CRUD (HR-only) + UI panel (FR-027).
- [X] T037b [US2] Vacancy analytics: record `vacancy_views`, expose per-vacancy view/application counts
  + pipeline funnel in `Employer/AnalyticsController` + UI (FR-029, E1).

**Checkpoint**: Two-sided flow complete — post, apply, screen, respond.

---

## Phase 5: User Story 3 — AI HR ranking & filtering (Priority: P2)

**Goal**: HR filters applicants by AI category and sorts by score; scores are explainable.
**Independent Test**: 20+ applicants → filter "Excellent/Strong" → shortlist shrinks & sorts by score.

### Tests
- [ ] T038 [P] [US3] Feature test: category filter reduces list & sorts by score; with a seeded mixed
  applicant set, assert ≥60% reduction while top-fit candidates are retained (SC-003) (`tests/Feature/RankingFilterTest.php`).

### Implementation
- [ ] T039 [US3] Ranking job: compute explainable factors + category via `AiMatchingService` (RAG top-K), persist.
- [ ] T040 [P] [US3] Pipeline filters (category multi-select, score sort) + factor breakdown UI in applicant detail.
- [ ] T041 [P] [US3] Bulk actions (`POST /applications/bulk-action`) + UI selection.

**Checkpoint**: HR screening effort measurably reduced (SC-003).

---

## Phase 6: User Story 4 — Personalized job feed (Priority: P2)

**Goal**: Signed-in candidate sees most-relevant vacancies first, improving with interactions.
**Independent Test**: Candidate with skills + saves/applies → feed top items align with profile.

### Tests
- [ ] T042 [P] [US4] Feature test: feed ranks by profile/signals over recency (`tests/Feature/FeedTest.php`).

### Implementation
- [ ] T043 [US4] `Candidate/FeedController` `GET /feed` (vector similarity + interaction signals) + fallback.
- [ ] T044 [P] [US4] Home/feed UI (`resources/js/pages/home.tsx`) personalized when authenticated.
- [ ] T045 [P] [US4] Saved jobs + saved searches endpoints & UI; feed consumes these signals.

**Checkpoint**: Personalized discovery live.

---

## Phase 7: User Story 5 — AI resume analysis (Priority: P3)

**Goal**: Resume upload extracts skills/seniority/experience, pre-fills profile, recommends jobs.
**Independent Test**: Upload sample resume → extracted fields presented for confirmation → recs shown.

### Tests
- [ ] T046 [P] [US5] Feature test: parse extracts fields; low-confidence falls back to manual (`tests/Feature/ResumeParseTest.php`).

### Implementation
- [ ] T047 [US5] `ResumeParser` service + queued parse job (safe file handling, reject malicious uploads).
- [ ] T048 [P] [US5] Resume upload + profile confirmation UI (`resources/js/pages/candidate/resume.tsx`).
- [ ] T049 [US5] Regenerate candidate `embedding` from confirmed profile; surface recommendations.
- [ ] T049a [P] [US5] Resume builder: guided form → generated resume/profile for candidates without an
  uploadable resume (FR-006) (`resources/js/pages/candidate/resume-builder.tsx`).

**Checkpoint**: Onboarding friction reduced.

---

## Phase 8: User Story 6 — AI vacancy assistance for HR (Priority: P3)

**Goal**: HR gets skill/salary/wording suggestions + duplicate detection while creating a vacancy.
**Independent Test**: Draft vacancy → request suggestions → accept/dismiss; near-duplicate warns on save.

### Tests
- [ ] T050 [P] [US6] Feature test: suggestions returned; duplicate detected; degrades when AI off (`tests/Feature/VacancySuggestTest.php`).

### Implementation
- [ ] T051 [US6] `POST /employer/vacancies/suggest` per contract; embedding-similarity duplicate check.
- [ ] T052 [P] [US6] Suggestion UI in vacancy editor (accept/dismiss chips, inline wording hints).

**Checkpoint**: Vacancy quality assistance live.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T053 [POL] SEO: JobPosting + Organization structured data, OG/Twitter tags, canonical URLs,
  friendly slugs, XML sitemap on all public pages (FR-042, SC-007).
- [ ] T054 [POL] [P] Accessibility pass: axe zero-violation gate on all pages; keyboard + screen-reader
  audit of candidate/HR flows (SC-006, Principle IV).
- [ ] T055 [POL] [P] Performance pass: Lighthouse CI budgets on public pages; code-split, lazy-load,
  image optimization, virtualization (SC-005, Principle II).
- [ ] T056 [POL] GDPR: data export + deletion/anonymization endpoints; consent handling (FR-043).
- [ ] T057 [POL] [P] Admin: company verification, moderation, audit-log views (FR-040).
- [ ] T058 [POL] Security hardening: rate limits on auth/apply/post, spam/fraud flags, email verification (FR-044/045).
- [ ] T059 [POL] AI degradation E2E: disable provider, verify browse/search/apply/post + non-AI labels (SC-009).
- [ ] T059a [POL] [P] Scalability check (NFR-006): seed ≈10k vacancies / ≈50k profiles / ≥5k applicants
  on one vacancy; verify search, pipeline, and public pages still meet NFR-001 budgets under load.
- [ ] T060 [POL] Run quickstart.md verification end-to-end; capture a `/run` project skill for launching the app.

---

## Dependencies & Execution Order

- **Setup (P1)** → **Foundational (P2)** blocks all stories.
- **US1 & US2 (both P1)** are the MVP; can be built in parallel after Foundational, integrate via
  the `applications` table.
- **US3, US4 (P2)** depend on US1/US2 data. **US5, US6 (P3)** are enhancers.
- **Polish (P9)** after desired stories; a11y/perf/SEO gates should be validated continuously, not only here.

### Parallel Opportunities
- All `[P]` Setup/Foundational tasks run in parallel.
- After Foundational: US1 and US2 tracks proceed in parallel; within a story, models → services →
  endpoints → UI, with `[P]` UI/tests concurrent.

## Implementation Strategy
1. Setup + Foundational.
2. US1 + US2 → validate → demo (MVP: two-sided search/apply/pipeline).
3. US3 → US4 → US5 → US6, each independently testable and shippable.
4. Polish gates (SEO/a11y/perf/GDPR/security) enforced throughout, finalized in Phase 9.
