# Contract: Salary Preference & Conversion

## PUT /profile/currency  (auth: talent)
**Body**: `{ "currency": "MDL" | "EUR" | "USD" }` → stores `preferred_currency` (FR-110).
**Response**: `200 { "currency": "EUR" }`

## Salary display (embedded in vacancy page props — no standalone endpoint)
For each vacancy the server returns a `salary` block already converted + rounded for the viewer:
```json
{
  "salary": {
    "display": { "min": 2300, "max": 2500, "currency": "EUR", "period": "month", "is_range": true },
    "original": { "min": 40000, "max": 45000, "currency": "MDL", "period": "month" },
    "rate": { "value": 0.0512, "as_of": "2026-07-14T09:00:00Z", "source": "ecb" },
    "approximate": true,
    "note": "Approximate conversion based on the latest available exchange rate."
  }
}
```
Rules (server-side, via `SalaryFormatter`):
- Convert with latest cached rate at view time; capture `rate.value`/`as_of` (FR-112).
- Round each bound independently by the 25/50 rule (FR-114); `display.min ≤ display.max` (FR-115).
- Identical rounded bounds → return a single `amount` instead of min/max (FR-115).
- Never mutate `original`; period unchanged by conversion (FR-116).
- If no fresh rate: omit `display`, return `original` + `"rate_unavailable": true` (edge case).

## GET /internal/salary/audit/{vacancy}  (auth: admin/hr) — audit/debug (FR-117)
Returns stored original values + the rate history used for conversions.
