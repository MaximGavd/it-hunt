# Contract: Applicant Management, Ranking & Decline

## GET /employer/vacancies/{vacancy}/applicants  (auth: hr)
**Query**: `group[]` (qualified|potential|needs_manual_review|does_not_meet_mandatory),
`sort` (match_score[default,desc]|application_date|experience|salary_expectation|skill_coverage|
seniority|status), `status[]`, `page`
```json
{
  "applicants": [
    { "application_id": 55, "name": "…", "current_role": "…",
      "match_score": 84, "match_category": "strong",
      "years_experience": 4, "main_technologies": ["PHP","Laravel"],
      "salary_expectation": { "amount": 2600, "currency": "EUR", "period": "month" },
      "application_date": "2026-07-10", "status": "under_review",
      "missing_mandatory": ["Docker"], "cv_available": true,
      "eligibility_group": "qualified" }
  ],
  "meta": { "total": 240, "grouped": {"qualified":180,"potential":40,"needs_manual_review":15,"does_not_meet_mandatory":5} }
}
```
Default sort: highest Match Score first (FR-154). Opening a CV writes `cv_access_logs` (FR-173).

## GET /employer/applications/{application}/score  (auth: hr) — explanation (FR-140)
```json
{ "score": 84, "category": "strong",
  "strengths": ["Matches all mandatory PHP requirements","4 years Laravel","English B2 met"],
  "missing": ["Docker not listed","Salary expectation above published range"] }
```
Explanation grounded in real data (no invented skills).

## POST /employer/applications/{application}/decline  (auth: hr) — one-click
**Body**: `{ "reason": string, "message"?: string }` (message preview/edit; dialog also lets HR cancel)
**Response**: `200 { "status": "declined", "notification_scheduled_for": "2026-07-15T07:00:00Z" }`
**Rules (FR-155/156)**: sets status `declined`; creates `decline_notifications` with `scheduled_send_at`
= next calendar day 10:00 in Talent's local tz; wording uses employer/company (no disallowed phrasing).
Automatic rejection only occurs if `vacancies.auto_reject_enabled=true` (else manual only, FR-151).

## GET /employer/vacancies/{vacancy}/analytics  (auth: hr) — FR-160
Views, unique visitors, wishlist count, applications, qualified count, interview invites, declines,
avg match score, avg salary expectation, conversion rate, time-to-first-application, time-to-shortlist.
No private Talent data without permission.
