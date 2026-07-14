# Implementation Plan: Vacancy Page (Talent & HR)

**Branch**: `002-vacancy-page` | **Date**: 2026-07-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-vacancy-page/spec.md` (clarified 2026-07-14)

## Summary

The vacancy page delivers the Talent and HR experiences on top of the 001 foundation: personalized
"For You" recommendations with grounded explanations, multi-currency salary display with audited
rounding, wishlist (+ privacy-preserving HR counts), Talent salary proposals, automated candidate
filters (AI-suggested, HR-approved), a 0–100 Match Score with bands and explanations, one-click
decline with a delayed next-day notification, HR analytics, and Google/LinkedIn/email auth. It reuses
001's stack, embedding/matching layer, and data model — extending rather than duplicating them. Per
clarifications: apply supports both guest and logged-in paths; salaries convert at the latest cached
rate at view time; Match Score uses a global default weighting with optional per-vacancy override;
automatic rejection is HR opt-in and off by default; LinkedIn is login-only in the MVP.

## Technical Context

**Language/Version**: PHP 8.4 (Laravel 12), TypeScript 5.7 / React 19 (Inertia 2).

**Primary Dependencies** (added on top of 001): Laravel Socialite (Google + LinkedIn OAuth2/OIDC),
a scheduled queue (`php artisan schedule` + queue workers) for delayed decline notifications, a
currency exchange-rate client + cache, and the existing `AiMatchingService` (matching, filter
suggestions, explanations) with deterministic fallback.

**Storage**: PostgreSQL 16 + `pgvector` (prod) / SQLite (dev) as in 001. New tables: `exchange_rates`,
`vacancy_filters`, `wishlist_items`, `salary_proposals`, `decline_notifications`, `social_accounts`,
`cv_access_logs`, plus extensions to `vacancies`, `applications`, `candidate_profiles`. Redis cache
for exchange rates and (optionally) memoized Match Scores.

**Testing**: PHPUnit (feature/unit — incl. a dedicated salary-rounding unit suite), Vitest/RTL
(wishlist button, salary display, filter editor), Playwright (guest + logged-in apply, decline flow),
axe (a11y), Lighthouse CI (perf).

**Target Platform**: Linux server + queue/scheduler workers; mobile-first responsive web.

**Project Type**: Web application (Laravel monolith + Inertia/React), extending 001.

**Performance Goals**: This feature's own targets are LCP < 2.5s, INP < 200ms, CLS < 0.1, list
filtering < 1s. **Public vacancy pages still meet the stricter 001/constitution budget of LCP < 2.0s**
(see Constitution Check). AI explanations and secondary analytics never block initial render.

**Constraints**: WCAG 2.2 AA; GDPR incl. embedding/AI-data deletion; CV access logged + RBAC; salary
original values immutable; AI suggests/scores but never finalizes decisions.

**Scale/Scope**: Inherits 001 scale (~10k vacancies, ~50k profiles, ≥5k applicants/vacancy);
~10–14 additional screens/surfaces (vacancy page, wishlist page, filter editor, applicant dashboard,
decline dialog, auth/role-select).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How this plan satisfies it | Status |
|-----------|----------------------------|--------|
| I. AI-First Matching | Reuses embeddings; adds explainable Match Score bands + AI filter suggestions; grounded explanations (no hallucinated skills, FR-102); deterministic fallback retained. | PASS |
| II. Performance | Public vacancy pages held to LCP < 2.0s (stricter of the two budgets); SSR content, async AI explanations, cached rates/scores, virtualized applicant lists. | PASS (see note) |
| III. Candidate-First & Free | Guest apply supported on the vacancy page (clarification 1); no paywall; mobile-first. | PASS |
| IV. Accessibility | WCAG 2.2 AA across salary info, wishlist buttons, applicant tables, dialogs; axe gate. | PASS |
| V. Security/Privacy/Trust | OAuth2/OIDC, no stored social passwords, CV access logging + RBAC, employer verification, GDPR incl. embedding deletion, wishlist/analytics identity privacy. | PASS |
| VI. Radical Simplicity | One-click decline; centralized salary formatter; LinkedIn import deferred (login-only MVP). | PASS |
| VII. SEO & Discoverability | Public vacancy pages keep 001's JobPosting/Organization schema + SSR. | PASS |

**Note on II**: The spec states LCP < 2.5s for this feature, but the constitution mandates < 2.0s for
public pages. Resolution: **public vacancy pages are held to < 2.0s**; the 2.5s figure applies only to
authenticated HR-heavy dashboards. No constitutional deviation.

## Project Structure

### Documentation (this feature)

```text
specs/002-vacancy-page/
├── plan.md              # This file
├── source-brief.md      # Original stakeholder brief (verbatim)
├── research.md          # Phase 0: decisions (rate source, rounding, OAuth, scheduling, privacy)
├── data-model.md        # Phase 1: new tables + extensions to 001 entities
├── quickstart.md        # Phase 1: run & verify this feature locally
├── contracts/           # Phase 1: API contracts
│   ├── salary.md        #   currency preference + conversion/rounding
│   ├── wishlist.md      #   save/remove + wishlist page + HR count
│   ├── filters.md       #   vacancy filters + AI suggestions + approval
│   ├── applicants.md    #   scored/grouped applicant list, ranking, decline
│   └── auth.md          #   Google/LinkedIn/email + role selection
└── tasks.md             # Phase 2: /speckit-tasks output (created later)
```

### Source Code (repository root) — additions to the 001 layout

```text
app/
├── Models/                    # + ExchangeRate, VacancyFilter, WishlistItem, SalaryProposal,
│                              #   DeclineNotification, SocialAccount, CvAccessLog
├── Http/Controllers/
│   ├── Candidate/             # + WishlistController, SalaryProposalController; Apply supports guest
│   ├── Employer/              # + VacancyFilterController, ApplicantController, DeclineController,
│   │                          #   VacancyAnalyticsController
│   └── Auth/                  # + SocialAuthController (Google/LinkedIn), RoleSelectionController
├── Services/
│   ├── Salary/                # SalaryFormatter (SINGLE source of rounding), CurrencyConverter
│   ├── Ai/                    # + FilterSuggester, MatchExplanationBuilder (grounded), weight resolver
│   └── Recommendation/        # ForYou recommender + confidence threshold
├── Jobs/                      # + ScoreApplicant, ScheduleDeclineNotification, RefreshExchangeRates
└── Policies/                  # CV access + wishlist privacy + vacancy management

resources/js/
├── pages/
│   ├── vacancy.tsx            # Talent vacancy page (For You, salary, wishlist, apply)
│   ├── candidate/wishlist.tsx # wishlist page
│   ├── employer/vacancy/*     # filter editor, applicant dashboard, analytics
│   └── auth/role-select.tsx   # post-social-login role choice
└── components/                # SalaryDisplay, WishlistButton, MatchScoreBadge, FilterEditor,
                               # ApplicantTable, DeclineDialog

routes/                        # web.php (Inertia) + api.php; auth.php extended for Socialite
config/                        # + config/currency.php (provider, cache TTL), services.php (OAuth)
tests/                         # Feature/Unit (rounding suite), e2e, a11y, perf
```

**Structure Decision**: Extend the 001 monolith. The salary rounding/conversion lives in ONE
`SalaryFormatter` service (FR-114) consumed everywhere. Delayed notifications use Laravel's scheduler
+ queue (a `scheduled_send_at` timestamp computed in the Talent's timezone). Social auth uses Laravel
Socialite. AI filter suggestions and match explanations extend `AiMatchingService`, keeping the
fallback path intact.

## Complexity Tracking

| Decision | Why Needed | Simpler Alternative Rejected Because |
|----------|------------|--------------------------------------|
| Separate `exchange_rates` table + scheduled refresh | FR-112/113/117 require stored, audited, auto-refreshed rates and per-display rate capture. | Converting on the fly without storage fails audit (FR-117) and makes displays non-reproducible. |
| `decline_notifications` with `scheduled_send_at` + scheduler | FR-156 requires next-day 10:00 Talent-local delayed send across channels. | Sending immediately violates the delayed-notification requirement and the respectful-timing UX. |
| Per-vacancy `match_score_weights` override | Clarification 3 — global default with optional override. | Fixed weights can't handle unusual roles; always-per-vacancy adds HR burden and hurts comparability. |
| Laravel Socialite for Google/LinkedIn | FR-170 secure OAuth2/OIDC without storing passwords. | Hand-rolling OAuth is error-prone and a security risk. |

> LinkedIn profile import is deliberately deferred (login-only MVP, clarification 5), reducing OAuth
> scope and GDPR surface per Principle VI.
