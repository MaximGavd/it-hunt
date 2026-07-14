# Phase 1 Data Model: Vacancy Page

Extends the 001 data model. New tables + additive columns on existing tables. Field lists indicative;
finalized in migrations. All money stored as integer minor units + currency to avoid float drift.

## Extensions to existing (001) tables

### candidate_profiles (add)
- `preferred_currency` enum: `MDL` | `EUR` | `USD` (default null → platform default)
- `preferred_titles` (json), `explicit_preferences` (json) — supplements existing prefs

### vacancies (add)
- Salary: `salary_amount` (nullable, fixed), `salary_min`, `salary_max` (nullable, range),
  `salary_currency`, `salary_period` enum: `hour` | `month` | `year` | `project`,
  `salary_is_range` bool
- Management: `status` enum extended → `draft` | `published` | `unpublished` | `paused` |
  `archived` | `closed`
- `match_score_weights` (json, nullable — per-vacancy override of global default; clarification 3)
- `auto_reject_enabled` bool default **false** (HR opt-in; clarification 4)

### applications (add — 001 already supports guest via nullable candidate_profile_id)
- `eligibility_group` enum: `qualified` | `potential` | `needs_manual_review` | `does_not_meet_mandatory`
- `missing_mandatory` (json — list of unmet mandatory filters)
- `status` enum: `new` | `under_review` | `shortlisted` | `interview_requested` |
  `interview_scheduled` | `offer` | `hired` | `declined` | `withdrawn`
- `recruiter_notes` handled via existing `application_notes` (001)

## New tables

### exchange_rates
- `id`, `base_currency`, `quote_currency`, `rate` (decimal), `source`, `fetched_at`
- unique(`base_currency`,`quote_currency`,`fetched_at`); latest row per pair used at view time
- Index: (`base_currency`,`quote_currency`,`fetched_at` desc)

### vacancy_filters
- `id`, `vacancy_id` → vacancies
- `category` (experience/seniority/skill/technology/language/education/certification/location/
  work_format/employment_type/salary/eligibility/portfolio/cv_completeness/keyword)
- `value` (string/json), `type` enum: `mandatory` | `preferred` | `optional` | `disqualifying`
- `source` enum: `hr` | `ai`, `approved_by` → users (nullable), `approved_at` (nullable)
- Rule: a vacancy MUST NOT be `published` while any `source=ai` filter has `approved_at` null (FR-143)

### wishlist_items
- `id`, `candidate_profile_id` → candidate_profiles, `vacancy_id` → vacancies, `created_at`
- unique(`candidate_profile_id`,`vacancy_id`) — idempotent save (SC-105)
- HR "Saved by N" = COUNT over vacancy_id; identities never exposed via this path (FR-122)

### salary_proposals
- `id`, `application_id` → applications (nullable if pre-application), `candidate_profile_id` (nullable
  for guests → use application guest fields), `vacancy_id`
- `amount` (int minor units), `currency`, `period`, `note` (nullable)
- `range_status` enum: `within` | `below` | `above` | `no_published_salary`

### decline_notifications
- `id`, `application_id` → applications, `reason` (enum/string), `message` (final text)
- `scheduled_send_at` (UTC; computed as next-day 10:00 in Talent's tz), `channels` (json:
  in_app/email/push), `sent_at` (nullable)
- Index: `sent_at IS NULL, scheduled_send_at` (scheduler sweep of due rows)

### social_accounts
- `id`, `user_id` → users, `provider` enum: `google` | `linkedin`, `provider_id`
- `linked_at`, `unlinked_at` (nullable); NO password/token secrets beyond what OAuth requires
- unique(`provider`,`provider_id`)

### cv_access_logs
- `id`, `hr_user_id` → users, `application_id` → applications, `accessed_at`, `ip_address`
- Append-only audit of CV views (FR-173)

## Rules & invariants

- **Salary immutability**: original `salary_*` fields never mutated by conversion; conversions are
  computed at read time and the display rate+timestamp are captured (FR-112/117).
- **Rounding**: only `SalaryFormatter` applies the 25/50 rule; range min ≤ max after rounding (FR-115).
- **Publish gate**: unapproved AI filters block publish (FR-143).
- **Auto-reject**: only when `vacancies.auto_reject_enabled = true`; otherwise failing candidates go to
  `does_not_meet_mandatory` and stay reviewable (FR-151).
- **Privacy**: wishlist count and analytics queries MUST NOT join to identities without a permitted
  action; CV opens MUST write `cv_access_logs`.
- **GDPR**: deleting a candidate cascades to embeddings, wishlist_items, salary_proposals, and
  AI-derived fields (FR-174).

## Match Score bands (from FR-140)

```text
90–100 Excellent · 80–89 Strong · 70–79 Good · 55–69 Potential · 40–54 Weak · 0–39 Does Not Meet
```
Boundary values (39/40, 54/55, 69/70, 79/80, 89/90) fixed by SC-109 tests.
