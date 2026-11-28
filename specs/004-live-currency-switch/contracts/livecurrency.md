# Contract: Live Currency Display

## Shared Inertia props (every page — no standalone endpoint) (FR-311)
**Rules**: `settings` continues from `POST /settings/popup` (header-footer-spec). Add shared
`exchangeRates`: map of `"BASE_QUOTE"` keys to `{ "rate": number, "as_of": "<ISO8601>", "source": string }`
built from latest `exchange_rates` rows at request time (FR-313).

## Vacancy salary block (embedded in search + detail props — no standalone endpoint)
```json
{
  "salary": {
    "original": {
      "min": 40000,
      "max": 45000,
      "currency": "MDL",
      "period": "month"
    }
  }
}
```
**Rules (FR-310/FR-320)**: `original` is authoritative; server MUST NOT send pre-converted `display`
on in-scope Talent pages. Client derives display when `settings.currency` changes using
`converted = original × rate` from `exchangeRates`. Period is unchanged by conversion (FR-116 from 002).
Rounding uses client `salary-format.ts` (FR-321). Identical rounded bounds → single amount (FR-115
from 002).

## Rate unavailable (embedded behaviour)
**Rules (FR-323)**: When no fresh rate exists for `original.currency` → `settings.currency`, omit
converted display, show `original` amounts only, and set `"conversion_unavailable": true` on the
computed client view. MUST NOT invent a converted figure.

## Existing settings route (owned by header-footer implementation)
`POST /settings/popup` with `{ "group": "currency", "value": "MDL"|"EUR"|"USD" }` stores session +
cookie and returns `back()`; callers SHOULD keep `preserveScroll` and `preserveState` so live client
recompute handles salary text (FR-300, FR-303). Profile `PUT /profile/currency` remains defined in
002 `salary.md` and is out of scope here.
