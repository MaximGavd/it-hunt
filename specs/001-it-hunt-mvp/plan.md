# Implementation Plan: IT-Hunt MVP — AI-First IT Recruitment Platform

**Branch**: `001-it-hunt-mvp` | **Date**: 2026-07-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-it-hunt-mvp/spec.md`

## Summary

IT-Hunt is a two-sided IT recruitment platform: candidates search/apply for free; employers/HR post
vacancies and manage an AI-ranked pipeline. The MVP delivers semantic job search, a candidate
application flow, an employer/HR pipeline with explainable AI Match Scores, a personalized feed, and
AI resume/vacancy assistance. It builds on the existing Laravel 12 + Inertia + React 19 + Tailwind v4
+ Vite monolith, adding: (1) a Postgres data model with vector embeddings for semantic search/match,
(2) an AI service layer (embeddings + LLM) accessed through a provider-agnostic interface with
deterministic fallback, and (3) SSR + SEO for public pages to meet Core Web Vitals budgets.

## Technical Context

**Language/Version**: PHP 8.4 (Laravel 12), TypeScript 5.7 / React 19 (Inertia 2).

**Primary Dependencies**: Laravel (Eloquent, Queue, Sanctum/Fortify for auth + social login),
Inertia SSR, Tailwind v4, Vite 6, a queue worker (database/Redis), an embeddings + LLM provider
accessed via an internal `AiMatchingService` interface.

**Storage**: PostgreSQL 16 with `pgvector` for embeddings (primary). SQLite remains for local/dev and
tests. Object storage (local disk in dev, S3-compatible in prod) for resumes/assets. Redis for
cache/queue in prod.

**Testing**: PHPUnit (feature + unit) for backend; Vitest/RTL for React components; Playwright for
end-to-end candidate/HR flows; axe for automated accessibility; Lighthouse CI for performance budgets.

**Target Platform**: Linux server (web + queue workers), modern browsers, mobile-first responsive web.

**Project Type**: Web application (server-rendered monolith with an Inertia/React frontend and an
internal AI service layer; vector DB co-located in Postgres).

**Performance Goals**: Lighthouse ≥ 95 mobile; LCP < 2.0s; INP < 200ms; CLS < 0.1; TTFB < 500ms;
search result API p95 < 300ms for cached embedding queries.

**Constraints**: Free for candidates; WCAG 2.2 AA; GDPR; AI must degrade gracefully; SEO structured
data on all public content; PII minimized before third-party AI calls.

**Scale/Scope**: MVP target ~10k vacancies, ~50k candidate profiles, thousands of applicants per
popular vacancy; ~25–35 screens across candidate/employer/HR/admin.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How this plan satisfies it | Status |
|-----------|----------------------------|--------|
| I. AI-First Matching | Embeddings for vacancies/profiles + LLM scoring behind `AiMatchingService`; explainable factors persisted on `applications`; deterministic keyword+filter fallback. | PASS |
| II. Performance as a Feature | Inertia SSR for public pages, pagination/virtualization for lists, code-splitting, Lighthouse CI gate in pipeline. | PASS |
| III. Candidate-First & Free | No paywall in candidate flows; anonymous browse/search; apply requires only minimal account/email; mobile-first. | PASS |
| IV. Accessibility | Radix UI primitives (already in stack) + axe CI gate; keyboard/focus/contrast baked into design system. | PASS |
| V. Security/Privacy/Trust | Fortify auth + email verification, company verification workflow, rate limiting, audit log table, GDPR export/delete; PII stripped before embedding external content. | PASS |
| VI. Radical Simplicity | One-click HR actions, minimal apply flow; new complexity tracked below. | PASS |
| VII. SEO & Discoverability | JobPosting/Organization schema, OG/Twitter tags, sitemap, friendly slugs on public pages. | PASS |

**Post-design re-check**: No new violations introduced by the data model or contracts (see below).

## Project Structure

### Documentation (this feature)

```text
specs/001-it-hunt-mvp/
├── plan.md              # This file
├── research.md          # Phase 0: decisions & rationale (competitors, AI stack, SSR)
├── data-model.md        # Phase 1: entities, relationships, migrations outline
├── quickstart.md        # Phase 1: how to run & verify the feature locally
├── contracts/           # Phase 1: API contracts (REST/Inertia endpoints)
│   ├── search.md
│   ├── applications.md
│   └── vacancies.md
└── tasks.md             # Phase 2: /speckit-tasks output (created later)
```

### Source Code (repository root)

Builds on the existing Laravel structure; new modules added, existing `app/Service.php` /
`app/Company.php` migrated into the `app/Models` namespace during implementation.

```text
app/
├── Models/                    # User, CandidateProfile, Company, Vacancy, Application,
│                              # SavedJob, SavedSearch, Notification, ResponseTemplate, AuditLog
├── Http/
│   ├── Controllers/
│   │   ├── Candidate/         # Search, Feed, Profile, Resume, Applications, SavedJobs
│   │   ├── Employer/          # Company, Vacancies, Pipeline, Analytics
│   │   ├── Hr/                # Applicant ranking/filtering, stage actions, templates
│   │   └── Admin/             # Verification, moderation, audit
│   ├── Requests/              # Form request validation per action
│   └── Middleware/            # Role/authorization, rate limiting
├── Services/
│   ├── Ai/                    # AiMatchingService (interface) + providers + FallbackMatcher
│   ├── Search/                # SemanticSearch (pgvector) + KeywordSearch fallback
│   ├── Resume/                # ResumeParser (extract skills/seniority/experience)
│   └── Seo/                   # Structured data + sitemap builders
├── Jobs/                      # Embedding generation, resume parsing, ranking (queued)
└── Policies/                  # Authorization policies per role/entity

resources/js/
├── pages/                     # Inertia pages: home/feed, search, vacancy, apply,
│                              # candidate/*, employer/*, hr/*, admin/*
├── components/                # Design-system components (extends existing Radix/shadcn set)
└── layouts/                   # Public, candidate, employer/HR, admin layouts

database/migrations/           # New tables + fix to existing services/companies scaffolding
routes/                        # web.php (Inertia) + api.php (JSON) split by role
tests/                         # Feature (PHPUnit), e2e (Playwright), a11y (axe), perf (Lighthouse CI)
```

**Structure Decision**: Single Laravel monolith with an Inertia/React frontend (matches the existing
starter kit and Principle II's SSR requirement). AI and search live in `app/Services` behind
interfaces so providers can be swapped and so a deterministic fallback path exists. Vector search is
co-located in Postgres via `pgvector` to avoid operating a separate vector database in the MVP
(revisit at scale — see Complexity Tracking).

**Canonical routing & terminology**: The domain entity is **`Vacancy`**. Public routes standardize on
`/jobs` — `/jobs` (search/list) and `/jobs/{slug}` (detail). The legacy `/services` route is
redirected to `/jobs` during T005 to avoid two names for one concept. "Job" is the user-facing term;
"Vacancy" is the internal/model term.

**Embedding dimension**: fixed to `N` from `config/ai.php` (default 1536); vector columns and ANN
indexes are created against that dimension. Changing the embedding model requires a re-embed migration.

## Complexity Tracking

| Decision | Why Needed | Simpler Alternative Rejected Because |
|----------|------------|--------------------------------------|
| PostgreSQL + pgvector (vs SQLite in prod) | Semantic search/matching needs vector similarity at scale; Principle I. | SQLite has no production-grade vector search; keyword-only fails the AI-first mandate. |
| Queue workers for embeddings/parsing/ranking | Keep request latency within Core Web Vitals budgets (Principle II) while doing AI work. | Synchronous AI calls would blow TTFB/INP budgets and couple UX to provider latency. |
| Provider-agnostic `AiMatchingService` + fallback | Principle I requires graceful degradation and explainability; avoids vendor lock-in. | A single hard-coded provider makes AI a single point of failure for core browsing. |

> Co-locating vectors in Postgres (not a dedicated vector DB) is a deliberate MVP simplification under
> Principle VI; a standalone vector store is deferred until scale requires it.
