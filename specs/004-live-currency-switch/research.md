# Phase 0 Research: Live Currency Switch

Documents decisions for the live currency switch on Talent vacancy-salary surfaces, building on 002
and clarifications from 2026-10-18.

## 1. Live update mechanism

**Decision**: Recompute displayed salaries in the browser when the shared Inertia `settings.currency`
prop changes, using original vacancy amounts and a rate snapshot already on the page (FR-300,
FR-320, clarification 2).

**Rejected**: Full Inertia reload or dropping `preserveState` on `POST /settings/popup` — updates
the chip but forces navigation latency and scroll jump, violating FR-303.

## 2. TypeScript rounding mirror

**Decision**: Port the 25/50 rule and range handling from PHP `SalaryFormatter` into
`resources/js/lib/salary-format.ts` as the only client entry point (FR-321, NFR-301). Rule:

1. If value divisible by 25 → keep.
2. Else round to nearest 50.
3. Exact midpoint → round up.

Range: round min and max independently; clamp so rounded min ≤ rounded max; collapse equal bounds.

| Input | Expected |
|------:|---------:|
| 2320 | 2300 |
| 2340 | 2350 |
| 2325 | 2325 |
| 2350 | 2350 |
| 2370 | 2350 |
| 2380 | 2400 |

Locked as a unit-test fixture (spec SC-302).

**Rejected**: Duplicating rounding inline in each page component — drift from PHP within one release cycle.

## 3. Exchange-rate snapshot shape

**Decision**: Share a compact `exchangeRates` object on every Inertia response via
`AppServiceProvider`, built from the latest row per supported pair in `exchange_rates` at request
time (FR-311, FR-313). Each entry: `{ rate, as_of, source }`. Cross-rates derive via EUR pivot when
a direct pair is missing (open question default).

**Rejected**: Embedding pre-converted min/max in page props — stale the moment currency changes and
violates the live-switch goal without a reload.

## 4. Display currency source of truth

**Decision**: Keep session + cookie from `POST /settings/popup` as the display currency for guests
and Talent (FR-302, header-footer-spec). Do not block live switch on `candidate_profiles.preferred_currency`
in this slice.

**Open (plan/impl)**: Optional one-way sync session → profile on login deferred to 002 T022.

**Rejected**: Making profile currency the only SSOT now — breaks guest browse and duplicates settings UX.

## 5. Vacancy salary prop shape

**Decision**: Talent list and detail props carry a `salary` object with `original` `{ min, max, currency,
period? }` and omit server-side `display` for in-scope pages; the client derives display from
`settings.currency` + snapshot (FR-310, FR-322).

**Rejected**: Continuing to pass flat `salary_min`/`salary_max`/`currency` only — forces full reload
to reinterpret amounts.

## 6. Shared UI component

**Decision**: One `VacancySalary` component + `useDisplaySalary` hook consumed by search cards,
vacancy detail, and future wishlist/recommendation rows (FR-301, SC-305).

**Rejected**: Page-local `salaryLabel()` helpers — already diverged between search and vacancy.

## Remaining implementation-level questions (carried to plan/impl)

- Direct currency pairs vs EUR pivot for missing pairs (integration choice).
- Vitest-only vs PHP cross-check for formatter parity (integration choice).
- Live-region copy for bulk salary updates (UX copy choice).
