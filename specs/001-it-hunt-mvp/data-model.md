# Phase 1 Data Model: IT-Hunt MVP

Conceptual data model derived from the spec's Key Entities. Field lists are indicative; exact columns
and indexes are finalized in migrations during implementation. Embeddings use `pgvector`.

**Embedding dimension**: `N = 1536` by default (matches common `text-embedding-3-small`-class
models). `N` is set from `config/ai.php` and MUST match the configured embedding model; changing the
model requires a re-embed migration. Vector columns below are written as `vector(N)`.

## Entities & Relationships

```text
User 1─1 CandidateProfile        (role = candidate)
User *─1 Company (via CompanyMember)   (role = employer/hr)
Company 1─* Vacancy
Vacancy 1─* Application *─1 CandidateProfile
Vacancy 1─* Application (guest)         (candidate_profile_id null; email+resume)
Application 1─* ApplicationNote          (HR-only)
Vacancy 1─* VacancyView                  (analytics)
CandidateProfile 1─* SavedJob *─1 Vacancy
CandidateProfile 1─* SavedSearch
User 1─* Notification
Company 1─* ResponseTemplate
* ─ AuditLog (polymorphic subject)
```

## Tables

### users
- `id`, `name`, `email` (unique), `password`, `email_verified_at`
- `role` enum: `candidate` | `employer` | `hr` | `admin`
- `provider`, `provider_id` (nullable, for social login)
- timestamps, soft delete (GDPR)

### candidate_profiles
- `id`, `user_id` → users
- `headline`, `bio`, `seniority` (junior/mid/senior/lead), `years_experience`
- `skills` (json/array), `technologies` (json/array), `languages` (json)
- `github_url`, `linkedin_url` (nullable), `portfolio_url`
- preferences: `salary_min`, `salary_max`, `work_type` (remote/hybrid/office),
  `preferred_locations` (json), `preferred_company_size`
- `resume_path`, `resume_parsed_at`
- `embedding` vector(N) — semantic profile representation
- timestamps, soft delete

### companies
- `id`, `name`, `slug` (unique), `description`, `size`, `website`, `logo_path`
- `verification_status` enum: `pending` | `verified` | `rejected`
- `verified_at`, timestamps, soft delete

### company_members
- `id`, `company_id` → companies, `user_id` → users
- `member_role` enum: `owner` | `hr`
- unique(`company_id`,`user_id`)

### vacancies
- `id`, `company_id` → companies, `slug` (unique), `title`, `description`
- `required_skills` (json), `technologies` (json), `seniority`, `languages` (json)
- `salary_min`, `salary_max`, `currency`
- `work_type` (remote/hybrid/office), `employment_type` (full/part/contract/intern)
- `location`, `status` enum: `draft` | `published` | `closed`
- `published_at`, `closed_at`
- `embedding` vector(N) — semantic vacancy representation
- SEO: `meta_title`, `meta_description`
- timestamps, soft delete
- Indexes: status+published_at, ivfflat/hnsw on `embedding`, GIN on skills/technologies

### applications
- `id`, `vacancy_id` → vacancies
- `candidate_profile_id` → candidate_profiles (**nullable** — null for guest applications)
- Guest fields (used when `candidate_profile_id` is null): `guest_email`, `guest_name`,
  `guest_resume_path`
- `stage` enum: `applied` | `screening` | `interview` | `offer` | `hired` | `rejected`
- `ai_match_score` (0–100, nullable until computed)
- `ai_category` enum: `excellent` | `strong` | `good` | `potential` | `weak` | `not_suitable`
- `ai_factors` (json — skills/experience/seniority/stack/language contributions), `ai_scored_at`
- `is_ai_scored` bool (false when fallback heuristic used)
- `cover_note`, timestamps
- CHECK: exactly one applicant identity — either `candidate_profile_id` set OR
  (`guest_email` + `guest_resume_path`) set.
- Duplicate prevention: unique(`vacancy_id`,`candidate_profile_id`) for registered;
  unique(`vacancy_id`,`guest_email`) for guests.
- Guest applications are scored from `guest_resume_path` text (no stored profile embedding).

### application_notes
- `id`, `application_id` → applications, `author_user_id` → users (HR/owner)
- `body`, `created_at` — internal, hiring-team-only visibility (FR-027)

### vacancy_views
- `id`, `vacancy_id` → vacancies, `viewer_user_id` (nullable), `session_hash`, `created_at`
- Powers FR-029 analytics; deduplicated per session within a window to avoid inflated counts.

### application_stage_events
- `id`, `application_id` → applications, `from_stage`, `to_stage`
- `actor_user_id` → users, `template_id` (nullable), `created_at`
- (drives status history + candidate notifications + audit)

### saved_jobs
- `id`, `candidate_profile_id`, `vacancy_id`, `created_at`; unique pair

### saved_searches
- `id`, `candidate_profile_id`, `query`, `filters` (json), `created_at`

### notifications
- `id`, `user_id`, `type`, `data` (json), `read_at`, `created_at`

### response_templates
- `id`, `company_id`, `type` enum: `invite` | `request_info` | `advance` | `reject`
- `subject`, `body`, `is_default`, timestamps

### audit_logs
- `id`, `actor_user_id`, `action`, `subject_type`, `subject_id`, `metadata` (json),
  `ip_address`, `created_at`

## Validation & Rules

- A `vacancy` can be `published` only if its `company.verification_status = verified` (FR-021).
- `applications` are immutable on `(vacancy_id, candidate_profile_id)` — re-apply is blocked (edge case).
- `closed` vacancies reject new applications and drop out of active search but keep a canonical page.
- GDPR deletion anonymizes `candidate_profiles`/`users` PII while retaining non-PII aggregates where
  a lawful basis exists.
- Embeddings are (re)generated by a queued job whenever the source text materially changes.

## State Transitions (Application)

```text
applied → screening → interview → offer → hired
   └──────────────┴───────────┴────────→ rejected (one-click, any stage)
```
Each transition writes an `application_stage_events` row, may send a notification using a
`response_template`, and is recorded in `audit_logs`.
