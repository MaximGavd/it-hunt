# Contract: Search & Feed

## GET /jobs  (public — semantic job search)
> Canonical search route. The legacy `/services` route 301-redirects to `/jobs` (see plan.md, T005).

**Query params**
- `q` (string, optional) — natural-language query; semantic when AI available
- `seniority`, `work_type`, `employment_type` (enum, repeatable)
- `technologies[]`, `languages[]` (repeatable)
- `salary_min`, `salary_max` (int), `company_size` (enum), `location` (string)
- `page`, `per_page` (pagination)

**Response (Inertia `search` page props)**
```json
{
  "results": [
    {
      "id": 123, "slug": "senior-frontend-engineer-acme",
      "title": "Senior Frontend Engineer", "company": {"name": "Acme", "slug": "acme"},
      "technologies": ["React","TypeScript"], "seniority": "senior",
      "work_type": "remote", "salary_min": 2000, "salary_max": 3500, "currency": "EUR",
      "relevance": 0.92, "published_at": "2026-07-10T00:00:00Z"
    }
  ],
  "meta": {"page": 1, "per_page": 20, "total": 137, "ai": true},
  "applied_filters": { "...": "..." }
}
```
- `meta.ai=false` and results labeled non-AI when the fallback matcher is used (FR-046).
- Empty results MUST return a non-empty `suggestions` array (broaden query / related roles).

## GET /feed  (auth: candidate — personalized feed)
- No query needed; ranks vacancies by candidate profile + interaction signals (FR-009).
- Same result shape as search; `meta.personalized=true`.

## Errors
- `422` invalid filters; `429` rate-limited. AI provider errors are caught server-side → fallback.
