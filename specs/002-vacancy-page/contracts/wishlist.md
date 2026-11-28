# Contract: Wishlist

## POST /wishlist/{vacancy}  (auth: talent) — save (idempotent)
**Response**: `200 { "saved": true }` (repeat calls keep `saved:true`, SC-105)

## DELETE /wishlist/{vacancy}  (auth: talent) — remove
**Response**: `200 { "saved": false }`

## GET /wishlist  (auth: talent) — wishlist page (Inertia props)
**Query**: `q`, `sort` (recently_saved|best_match|newest|highest_salary|deadline), filters, `page`
```json
{
  "items": [
    { "vacancy": { "id": 1, "slug": "...", "title": "...", "company": {"name":"..."},
      "salary": { "...": "see salary.md" }, "match_score": 84, "status": "published",
      "application_status": "under_review", "expired": false }
  ],
  "meta": { "total": 12, "sort": "recently_saved" }
}
```
Supports remove + apply inline; shows expired vacancies, salary updates, application status (FR-121).

## GET /employer/vacancies/{vacancy}/wishlist-count  (auth: hr)
**Response**: `200 { "saved_by": 37 }` — COUNT only; NO identities (FR-122, SC-106).
Identities become available through the applicant list only after the Talent applies / opts in.
