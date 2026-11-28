# Phase 1 Data Model: Live Currency Switch

Extends the 002 data model. New tables + additive columns on existing tables. Field lists indicative;
finalized in migrations. All money stored as integer minor units + currency to avoid float drift.

## Extensions to existing (002) tables

None. Vacancy published salaries continue to use existing `salary_min`, `salary_max`, and `currency`
on `vacancies` as authoritative originals. Display currency remains session/cookie settings, not a
new column in this slice.

## New tables

### exchange_rates
- `id`, `base_currency`, `quote_currency`, `rate` (decimal), `source`, `fetched_at`
- unique(`base_currency`,`quote_currency`,`fetched_at`); latest row per pair used at page render
- Index: (`base_currency`,`quote_currency`,`fetched_at` desc)

## Rules & invariants

- **Salary immutability**: original `salary_min`, `salary_max`, and `currency` on `vacancies` are
  never updated by conversion; client display is derived at read time from originals + rate snapshot
  (FR-312, FR-112 from 002).
- **Rounding**: PHP `SalaryFormatter` and client `salary-format.ts` both apply the 25/50 rule; range
  min ≤ max after rounding (FR-321, FR-115 from 002).
- **No converted persistence**: the database MUST NOT store Talent-specific converted salary amounts.
- **Privacy**: rate tables contain no personal data; settings cookies hold display currency only.
- **GDPR**: deleting a Talent does not require new cascades; `exchange_rates` is not user-scoped.

## Rounding rule (from FR-321)

```text
÷25 exact → keep · else nearest 50 · midpoint → up · range bounds independent · equal → single amount
```
Boundary behaviour for the six SC-302 vectors and range order in SC-303 are fixed by automated tests,
not by schema.
