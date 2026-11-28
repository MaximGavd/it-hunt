# Contract: Applications & HR Pipeline

## POST /vacancies/{vacancy}/apply  (candidate OR guest)
**Registered body**: `{ "resume_id"?: int, "cover_note"?: string }` (resume optional if profile has one)
**Guest body** (no account, FR-007a): `{ "guest_email": string, "guest_name": string, "resume": file, "cover_note"?: string }`
**Rules**: blocked if vacancy `closed`; duplicate blocked → `409` (by `(vacancy, candidate)` for
registered, by `(vacancy, guest_email)` for guests); guest resume file validated/sanitized.
**Response**: `201 { "application_id": int, "stage": "applied", "guest": true|false }`
**Side effects**: queue job computes `ai_match_score`, `ai_category`, `ai_factors` — from the profile
embedding for registered candidates, or from the uploaded resume text for guests.

## GET /employer/vacancies/{vacancy}/pipeline  (auth: employer/hr)
**Query**: `category[]` (excellent…not_suitable), `stage[]`, `sort` (score_desc default), `page`
**Response (Inertia props)**
```json
{
  "vacancy": {"id": 1, "title": "..."},
  "applicants": [
    {
      "application_id": 55, "candidate": {"headline": "React dev", "seniority": "senior"},
      "ai_match_score": 92, "ai_category": "excellent",
      "ai_factors": {"skills": 0.95, "experience": 0.9, "seniority": 1.0, "stack": 0.93, "language": 0.8},
      "is_ai_scored": true, "stage": "applied"
    }
  ],
  "meta": {"total": 240, "filtered": 32, "page": 1}
}
```
- Filtering by `category` MUST reduce the list; sorting defaults to descending `ai_match_score` (FR-024).

## POST /applications/{application}/action  (auth: hr) — one-click stage actions
**Body**: `{ "action": "invite" | "request_info" | "advance" | "reject", "template_id"?: int, "message"?: string }`
**Rules**: `reject` is a single call with a default per-company template (FR-026); any action writes an
`application_stage_events` row, notifies the candidate, and appends an `audit_logs` entry.
**Response**: `200 { "stage": "rejected", "notified": true }`

## POST /applications/bulk-action  (auth: hr)
**Body**: `{ "application_ids": [int], "action": "...", "template_id"?: int }` (FR-027)
