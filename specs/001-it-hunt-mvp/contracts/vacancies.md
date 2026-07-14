# Contract: Vacancies & Company

## POST /employer/vacancies  (auth: employer/hr)
**Body**
```json
{
  "title": "Senior Frontend Engineer",
  "description": "...",
  "required_skills": ["React","TypeScript"], "technologies": ["Next.js"],
  "seniority": "senior", "languages": ["English","Romanian"],
  "salary_min": 2000, "salary_max": 3500, "currency": "EUR",
  "work_type": "remote", "employment_type": "full", "location": "Chișinău",
  "status": "draft"
}
```
**Rules**: `status=published` requires `company.verification_status=verified` (FR-021) else `403`.
**Response**: `201 { "id": int, "slug": "...", "status": "draft" }`
**Side effects**: queue job generates vacancy `embedding`.

## POST /employer/vacancies/suggest  (auth: employer/hr) — AI vacancy assistance
**Body**: `{ "title": string, "description": string, "technologies"?: [string] }`
**Response (FR-028)**
```json
{
  "suggested_skills": ["React","TypeScript","Testing"],
  "salary_range": {"min": 1800, "max": 3200, "currency": "EUR"},
  "wording_improvements": ["Replace 'rockstar' with 'experienced engineer'"],
  "missing_info": ["No location specified"],
  "possible_duplicate": {"vacancy_id": 88, "similarity": 0.91}
}
```
- Degrades to empty suggestions (never blocks saving) when AI unavailable (FR-046).

## GET /jobs/{slug}  (public — SEO vacancy page)
- Server-rendered; emits JobPosting structured data, OG/Twitter tags, canonical URL (FR-042).
- `closed` vacancies render a "position closed" state but keep the canonical page.

## GET /companies/{slug}  (public)
- Server-rendered company page with Organization schema and active vacancies list.

## POST /admin/companies/{company}/verify  (auth: admin)
**Body**: `{ "decision": "verified" | "rejected", "reason"?: string }` → writes `audit_logs` (FR-040).
