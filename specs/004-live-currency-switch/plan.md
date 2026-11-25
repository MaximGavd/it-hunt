# Implementation Plan: Live Currency Switch (Talent)

**Branch**: `004-live-currency-switch` | **Date**: 2026-10-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/004-live-currency-switch/spec.md` (clarified 2026-10-18)

## Summary

Live Currency Switch delivers instant vacancy salary re-display for **Talent** on top of the 001/002
foundation: when display currency changes in the footer or Settings popup, every vacancy salary on
the current page recomputes client-side from authoritative originals and a cached rate snapshot,
without a browser reload. It adds minimal exchange-rate persistence and Inertia shared props, a
TypeScript formatter mirroring the existing PHP `SalaryFormatter`, a shared React hook and
`VacancySalary` component wired into search and vacancy pages (and ready for wishlist/recommendation
surfaces). It reuses session/cookie settings from the header-footer spec and defers 002's profile
currency endpoint and salary audit API. Per clarifications: all Talent vacancy-salary surfaces;
client-side recompute; focused slice deferring profile PUT and audit.

## Technical Context

**Language/Version**: PHP 8.4 (Laravel 12), TypeScript 5.7 / React 19 (Inertia 2).

**Primary Dependencies** (added on top of 002): scheduled rate refresh job and `RateProvider` adapter
(from 002 plan), Inertia shared `exchangeRates` snapshot, client `salary-display` utilities, and the
existing `SalaryFormatter` / `CurrencyConverter` services as the server reference implementation.

**Storage**: PostgreSQL 16 + `pgvector` (prod) / SQLite (dev) as in 001. New table: `exchange_rates`.
No new columns on `vacancies` for converted amounts. Redis or database cache for rate reads optional.

**Testing**: PHPUnit through `composer test`; Vitest for client rounding (SC-302, SC-303);
TypeScript through `npm run types`; formatting through `npm run format:check`; read-only ESLint
through `npx eslint .`; `npm run build` for frontend integration; manual quickstart for SC-300/301/304.

**Target Platform**: Linux server + queue/scheduler workers; mobile-first responsive web.

**Project Type**: Web application (Laravel monolith + Inertia/React), extending 002.

**Performance Goals**: This feature's own targets are synchronous client recompute for ≤ 50 salaries,
INP < 200ms on currency change. **Public vacancy and search pages still meet the stricter
001/constitution budget of LCP < 2.0s** (see Constitution Check). Rate snapshot is shared once per
request and must not block first paint.

**Constraints**: WCAG 2.2 AA (NFR-302); original salary values immutable (FR-312); AI suggests/scores
but never finalizes decisions.

**Scale/Scope**: Inherits 001 scale (~10k vacancies, ~50k profiles); ~2 primary screens now (search,
vacancy detail) plus shared component for future 002 cards.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How this plan satisfies it | Status |
|-----------|----------------------------|--------|
| I. AI-First Matching | No change to matching; reuses 001/002 embeddings unchanged; this feature is display-only. | PASS |
| II. Performance | Small shared rate snapshot; client recompute is O(n) on visible rows; public pages held to LCP < 2.0s; currency change stays within INP budget (NFR-300). | PASS (see note) |
| III. Candidate-First & Free | Guests get live switch; no paywall; mobile-first footer controls. | PASS |
| IV. Accessibility | Live salary updates exposed to AT; keyboard currency controls; axe gate on touched components (NFR-302, WCAG 2.2 AA). | PASS |
| V. Security/Privacy/Trust | Rates are public market data; no new PII; session settings unchanged. | PASS |
| VI. Radical Simplicity | One TS formatter, one hook, one display component; defers profile sync and audit API. | PASS |
| VII. SEO & Discoverability | Public pages keep 001 SSR/JobPosting; salary text hydrates client-side from props already in HTML. | PASS |

**Note on II**: The spec targets INP < 200ms on currency change while the constitution mandates the
same globally. Resolution: **client recomputation is bounded to visible list size and runs
synchronously without network I/O on switch**; the looser concern is only adding snapshot bytes to
shared props, kept minimal. Public pages remain held to LCP < 2.0s. No constitutional deviation.

## Project Structure

### Documentation (this feature)

```text
specs/004-live-currency-switch/
├── plan.md              # This file
├── research.md          # Phase 0: client-side switch, TS formatter, rate snapshot, session SSOT
├── data-model.md        # Phase 1: exchange_rates + money invariants
├── quickstart.md        # Phase 1: run & verify locally
├── contracts/
│   └── livecurrency.md  # Shared props + client conversion rules
└── tasks.md             # Phase 2: task breakdown — every checkbox unchecked
```

### Source Code (repository root) — additions to the 002 layout

```text
app/
├── Models/                    # + ExchangeRate
├── Services/Salary/           # + RateProvider, RefreshExchangeRates job (minimal)
└── Providers/                 # AppServiceProvider: share exchangeRates snapshot

database/migrations/           # + exchange_rates table

resources/js/
├── lib/                       # + salary-format.ts, use-display-salary.ts
├── components/                # + vacancy-salary.tsx
└── pages/                     # search.tsx, vacancy.tsx wire VacancySalary

config/                        # + config/currency.php (if not from 002 T003)
tests/
├── Unit/                      # SalaryFormatterTest (002); + salary-format.test.ts (Vitest)
└── Feature/                   # + LiveCurrencySwitchTest.php

routes/                        # unchanged (POST /settings/popup only)
```

**Structure Decision**: Extend the 002 monolith. PHP `SalaryFormatter` remains the server source of
truth; TypeScript mirrors it for live switch (FR-321, NFR-301). `exchangeRates` is shared via Inertia
once per request (FR-311). Scheduled job refreshes `exchange_rates` per 002 plan (FR-113). No new
REST routes for conversion.

**Canonical terminology**: The spec/UI actor term is **Talent** (never "Candidate") — it is what
this feature's screens, contracts (`auth: talent`), and requirement text use. Persistence names are
unchanged: the table stays `candidate_profiles` and the foreign key stays `candidate_profile_id`,
carried over from 002. No table, column, or namespace rename is implied by the terminology —
`app/Http/Controllers/Candidate/` keeps its path; only user-facing and spec language says Talent.

## Complexity Tracking

| Decision | Why Needed | Simpler Alternative Rejected Because |
|----------|------------|--------------------------------------|
| TypeScript formatter mirroring PHP | NFR-301 requires no drift; live switch cannot round-trip the server on every chip change (FR-300). | Server-only formatting fails FR-300 when `preserveState` keeps stale props. |
| Shared Inertia `exchangeRates` snapshot | FR-311/313 need rates at render; client must not fetch ad hoc on every toggle (clarification 2). | Per-toggle API call adds latency and breaks INP budget. |
| `exchange_rates` table + scheduled refresh | FR-311 depends on persisted latest rates (FR-113 from 002). | Hard-coded rates fail multi-currency demos and drift from market. |

> Profile `preferred_currency` sync and the salary audit endpoint stay in 002 scope, reducing duplicate
> persistence paths and keeping this slice shippable under Principle VI.
