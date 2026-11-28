# Contract: Vacancy Filters (AI-suggested, HR-approved)

## POST /employer/vacancies/{vacancy}/filters/suggest  (auth: hr)
**Body**: `{ "description": string, "title"?: string }`
**Response (FR-143)** — suggestions carry `source:"ai"` and are unapproved until HR acts:
```json
{
  "suggestions": [
    { "category": "skill", "value": "PHP", "type": "mandatory", "source": "ai" },
    { "category": "skill", "value": "Docker", "type": "preferred", "source": "ai" },
    { "category": "language", "value": "English B2", "type": "mandatory", "source": "ai" },
    { "category": "experience", "value": "min_years:3", "type": "mandatory", "source": "ai" }
  ]
}
```
- Degrades to empty suggestions when AI unavailable (never blocks); HR can add custom filters.

## PUT /employer/vacancies/{vacancy}/filters  (auth: hr) — approve/edit/set
**Body**: array of filters with `type` and, for AI ones, an explicit approval:
```json
{ "filters": [
  { "category":"skill","value":"PHP","type":"mandatory","source":"ai","approved": true },
  { "category":"skill","value":"React","type":"optional","source":"hr" }
] }
```
**Rules**: each `source:"ai"` filter must be `approved:true` (sets `approved_by`/`approved_at`).

## Publish gate
`POST /employer/vacancies/{vacancy}/publish` returns `409 { "error": "unapproved_ai_filters", "ids": [...] }`
if any AI filter is unapproved (FR-143, SC-107).

## Eligibility (applied at scoring time)
Missing **mandatory** → strongly lowers eligibility / `does_not_meet_mandatory`; missing **optional**
→ no block (FR-144). `disqualifying` match → excluded from qualified group.
