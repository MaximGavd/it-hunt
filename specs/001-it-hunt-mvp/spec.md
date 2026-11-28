# Feature Specification: IT-Hunt MVP — AI-First IT Recruitment Platform

**Feature Branch**: `001-it-hunt-mvp`

**Created**: 2026-07-14

**Status**: Draft

**Input**: IT-Hunt project brief — the best IT-focused recruitment platform in Moldova, better than
Rabota.md / LinkedIn Jobs / hh.ru: fast, modern, AI-powered, mobile-first, accessible, SEO-friendly,
free for candidates.

## Overview

IT-Hunt connects IT candidates in Moldova with employers. Candidates search and apply for free;
employers post vacancies and manage a hiring pipeline; HR reviews AI-ranked applicants with
one-click actions. AI provides semantic matching, personalized feeds, resume analysis, and
applicant ranking. This spec defines the MVP scope: the smallest coherent product that beats
incumbents on search accuracy, speed, and simplicity.

## User Personas *(summary)*

- **Candidate** — an IT professional or student (Frontend, Backend, Full Stack, DevOps, QA,
  Designer, PM, Data/AI/ML, Security, etc.) looking for a job with minimal effort. Primary, free.
- **Employer** — a company that owns a company profile and one or more vacancies.
- **HR / Recruiter** — a member of an employer who screens applicants and runs the pipeline.
- **Administrator** — platform staff who verify companies, moderate content, and manage abuse.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Candidate finds and applies to a relevant job (Priority: P1)

A candidate lands on IT-Hunt (often from a search engine), searches or browses IT jobs, filters by
technology/seniority/location/work-type, opens a vacancy, and applies — with or without an account
— in the fewest possible steps. **Guest apply**: a candidate may apply with only an email and a
resume (no full profile/account required); the resume text drives matching for that application.
Search is semantic: typing "React" surfaces "Frontend Engineer" and "JavaScript Engineer" roles
even without exact wording.

**Why this priority**: Candidate supply and successful applications are the core value and the
network-effect engine. Without this, nothing else matters. This alone is a viable MVP.

**Independent Test**: Seed vacancies, open the site as an anonymous visitor, search "React", confirm
semantically related roles appear ranked by relevance, open one, and submit an application; verify
the employer receives it.

**Acceptance Scenarios**:

1. **Given** published vacancies exist, **When** a visitor searches "React", **Then** results include
   roles titled "Frontend Engineer"/"JavaScript Engineer" whose stack matches, ranked by relevance.
2. **Given** a vacancy is open, **When** the candidate applies with a resume, **Then** the application
   is recorded, the candidate sees confirmation, and the employer's pipeline shows it.
2a. **Given** a visitor with no account, **When** they apply with email + resume, **Then** a guest
   application is recorded (no account required) and the employer's pipeline shows it with a
   resume-derived Match Score.
3. **Given** filters for seniority/technology/work-type/location, **When** the candidate applies them,
   **Then** the result list updates to only matching vacancies without a full page reload.
4. **Given** a candidate is on a phone, **When** they complete search → view → apply, **Then** every
   step is fully operable on mobile.

---

### User Story 2 - Employer/HR posts a vacancy and manages applicants (Priority: P1)

An employer creates a company profile and publishes a vacancy. HR sees incoming applicants in a
pipeline, each with an AI Match Score and category, and moves candidates through stages.

**Why this priority**: Demand side. Vacancies are the inventory candidates search; without employer
posting there is nothing to match against. Required for a two-sided MVP.

**Independent Test**: Register an employer, create a company, publish a vacancy, have a candidate
apply, and confirm the applicant appears in the pipeline with a score and category.

**Acceptance Scenarios**:

1. **Given** a verified employer, **When** they publish a vacancy with title/stack/seniority/
   location/salary, **Then** it becomes publicly searchable and SEO-indexable.
2. **Given** applicants exist, **When** HR opens the vacancy pipeline, **Then** each applicant shows
   an AI Match Score (0–100) and category (Excellent…Not Suitable) with a short explanation.
3. **Given** an applicant, **When** HR clicks a stage action (Invite / Request info / Advance /
   Reject), **Then** the applicant moves stage and the candidate is notified with the appropriate
   (customizable) message — rejection is a single click.

---

### User Story 3 - AI HR ranking & filtering reduces screening effort (Priority: P2)

HR filters a large applicant list by AI category and sorts by Match Score, reviewing only strong
matches first, instead of reading every application.

**Why this priority**: This is the "significantly better than competitors" HR promise. High value
but depends on P1/P2 data existing first.

**Independent Test**: With 20+ seeded applicants of varying fit, filter to "Excellent/Strong",
confirm the shortlist is materially smaller and correctly ordered by score.

**Acceptance Scenarios**:

1. **Given** many applicants, **When** HR filters by category "Excellent Match" + "Strong Match",
   **Then** only those applicants show, sorted by descending Match Score.
2. **Given** a Match Score, **When** HR opens an applicant, **Then** the score's contributing factors
   (skills, experience, seniority, stack, language) are shown for explainability.

---

### User Story 4 - Personalized job feed for signed-in candidates (Priority: P2)

A signed-in candidate sees a personalized feed of the most relevant vacancies first, improving as
they save jobs, apply, and interact.

**Why this priority**: Drives retention and "less searching, more applying." Requires candidate
profiles and interaction history from P1.

**Independent Test**: Create a candidate with a known skill profile, record a few saves/applies,
reload the feed, confirm top items align with the profile over generic recency ordering.

**Acceptance Scenarios**:

1. **Given** a candidate profile with skills, **When** they open the home feed, **Then** the most
   semantically relevant vacancies appear before generic/recent ones.
2. **Given** the candidate saves/applies to jobs, **When** they return later, **Then** the feed
   reflects those signals.

---

### User Story 5 - AI resume analysis on upload (Priority: P3)

When a candidate uploads a resume, AI extracts skills, technologies, seniority, and years of
experience, pre-fills the profile, suggests improvements/missing skills, and recommends vacancies.

**Why this priority**: Reduces onboarding friction and improves match quality, but the platform is
usable without it (manual profile entry). Enhancer, not gate.

**Independent Test**: Upload a sample resume, confirm extracted skills/seniority populate the
profile draft for candidate confirmation and that recommendations appear.

**Acceptance Scenarios**:

1. **Given** an uploaded resume (PDF/DOCX), **When** processing completes, **Then** extracted
   skills/technologies/seniority/experience are presented for the candidate to confirm or edit.
2. **Given** extraction fails or is low-confidence, **When** the candidate proceeds, **Then** they can
   fill the profile manually without being blocked.

---

### User Story 6 - AI vacancy assistance for HR (Priority: P3)

While creating a vacancy, HR receives AI suggestions: required skills, missing information, salary
range, technologies, wording/inclusiveness improvements, and duplicate detection.

**Why this priority**: Improves vacancy quality and match accuracy; optional assist on top of P2.

**Independent Test**: Draft a vacancy, request AI suggestions, confirm skills/salary/wording
suggestions appear as accept/dismiss items, and that saving a near-duplicate triggers a warning.

**Acceptance Scenarios**:

1. **Given** a draft vacancy, **When** HR requests suggestions, **Then** recommended skills, salary
   range, and wording improvements are offered as accept/dismiss suggestions.
2. **Given** a near-duplicate of an existing vacancy, **When** HR saves, **Then** the system warns of
   the potential duplicate.

---

### Edge Cases

- **No results**: A search or filter combination with zero matches shows a helpful empty state with
  suggested broader queries or related roles — never a dead end.
- **AI unavailable**: If the AI/matching service is down, search falls back to deterministic
  keyword/filter results, clearly labeled as non-AI; applying and browsing still work.
- **Duplicate application**: A candidate cannot apply to the same vacancy twice; the UI reflects
  "already applied" state.
- **Unverified employer**: An employer whose company is not yet verified cannot publish public
  vacancies (or vacancies are clearly marked/limited pending verification).
- **Expired / closed vacancy**: Closed vacancies stop accepting applications and are removed from
  active search but keep a canonical page (marked closed) for SEO and returning links.
- **Resume parsing failure / malicious upload**: Unsupported or malicious files are rejected safely;
  candidate can still proceed manually.
- **Large applicant volume**: A vacancy with thousands of applicants loads via pagination/
  virtualization without breaching performance budgets.
- **GDPR deletion**: When a candidate requests deletion, personal data is removed/anonymized while
  preserving employers' lawful aggregate records where permitted.
- **Spam / fraud**: Abnormal posting or application rates are rate-limited and flagged for admin.

## Requirements *(mandatory)*

### Functional Requirements — Candidate

- **FR-001**: System MUST let visitors search and browse published vacancies without an account.
- **FR-002**: Search MUST be semantic — related titles/skills match without exact keywords — and MUST
  return results ranked by relevance.
- **FR-003**: System MUST provide filters: seniority, technologies, languages, salary, company size,
  work type (remote/hybrid/office), and employment type.
- **FR-004**: Users MUST be able to register and log in, including via social login.
- **FR-005**: Candidates MUST be able to create a profile with skills, experience, and portfolio
  links (e.g., GitHub, optional LinkedIn).
- **FR-006**: Candidates MUST be able to upload a resume and/or use a resume builder.
- **FR-007**: Candidates MUST be able to apply to a vacancy, save jobs, and save searches.
- **FR-007a**: Visitors MUST be able to apply as a guest using only an email and a resume, without
  creating an account; the guest application is scored from the resume text and appears in the
  employer pipeline like any other application.
- **FR-008**: Candidates MUST see their application list with current status.
- **FR-009**: Signed-in candidates MUST receive a personalized job feed that adapts to their profile
  and interactions (saves, applications, clicks).
- **FR-010**: System MUST notify candidates of status changes (invited, rejected, info requested).
- **FR-011**: On resume upload, system MUST extract skills, technologies, seniority, and years of
  experience and present them for candidate confirmation, with graceful manual fallback.

### Functional Requirements — Employer / HR

- **FR-020**: Employers MUST be able to create and manage a company profile.
- **FR-021**: Companies MUST be verifiable before publishing public vacancies.
- **FR-022**: HR MUST be able to create, edit, publish, close, and delete vacancies.
- **FR-023**: Each applicant MUST receive an AI Match Score (0–100) and category (Excellent, Strong,
  Good, Potential, Weak, Not Suitable) with an explanation of contributing factors.
- **FR-024**: HR MUST be able to filter applicants by AI category and sort by Match Score.
- **FR-025**: HR MUST be able to move applicants through pipeline stages with one-click actions:
  Invite to interview, Request information, Advance stage, Reject.
- **FR-026**: Rejection MUST be a single click and send a respectful, per-company customizable message.
- **FR-027**: HR MUST be able to add notes and internal comments on an applicant (visible to the
  hiring team only) and perform bulk actions on selected applicants.
- **FR-028**: When creating a vacancy, system MUST offer AI suggestions (skills, salary range,
  technologies, wording/inclusiveness, missing info) and detect likely duplicates.
- **FR-029**: Employers MUST see basic analytics per vacancy: view count, application count, and a
  pipeline funnel (applied → screening → interview → offer → hired), with counts updating as
  applicants move stages.

### Functional Requirements — Platform / Admin / Cross-cutting

- **FR-040**: Administrators MUST be able to verify companies, moderate content, and act on flagged
  spam/fraud.
- **FR-041**: System MUST support four roles — Candidate, Employer, HR, Administrator — with
  appropriate authorization boundaries.
- **FR-042**: Public job and company pages MUST expose structured data (JobPosting, Organization),
  Open Graph/Twitter metadata, canonical URLs, friendly slugs, and appear in an XML sitemap.
- **FR-043**: System MUST support GDPR data export and deletion for personal data.
- **FR-044**: System MUST rate-limit and protect against spam/fraud, and MUST record audit logs of
  sensitive actions.
- **FR-045**: System MUST verify email addresses on registration.
- **FR-046**: When AI services are unavailable, system MUST degrade to deterministic search/ranking
  and label results accordingly, without blocking browse/apply/post flows.

### Non-Functional Requirements

- **NFR-001 (Performance)**: Public pages MUST meet Lighthouse ≥ 95 (mobile), LCP < 2.0s, INP < 200ms,
  CLS < 0.1, TTFB < 500ms. Large lists MUST paginate or virtualize.
- **NFR-002 (Accessibility)**: All screens MUST conform to WCAG 2.2 AA (keyboard, screen reader,
  focus, contrast, reduced motion, labeled forms).
- **NFR-003 (Security/Privacy)**: The security/privacy behaviors in FR-043/FR-044/FR-045 MUST hold
  across the whole platform; additionally, PII MUST be minimized before any third-party AI processing.
- **NFR-004 (SEO)**: The structured-data/metadata behavior in FR-042 MUST hold on all public content,
  which MUST be server-rendered.
- **NFR-005 (Mobile-first)**: Every candidate flow fully operable on mobile.
- **NFR-006 (Scalability)**: Architecture MUST sustain the target scale (≈10k vacancies, ≈50k
  candidate profiles, ≥5k applicants on a popular vacancy) while still meeting NFR-001 budgets, and
  MUST allow future expansion beyond Moldova without re-architecture.
- **NFR-007 (AI explainability)**: The explainability required by FR-023 MUST apply to every
  AI-generated score/match shown to any user.

### Key Entities

- **User**: Account with a role (Candidate/Employer-HR/Admin), credentials, verification state.
- **CandidateProfile**: Skills, experience, seniority, languages, portfolio/GitHub/LinkedIn,
  preferences (salary, work type, locations, company size), resume file(s), derived embedding.
- **Company**: Name, description, size, verification state, branding; owns vacancies and HR members.
- **Vacancy**: Title, description, required skills/technologies, seniority, languages, salary range,
  work type, employment type, location, status (draft/published/closed), slug, derived embedding.
- **Application**: Links an applicant to a vacancy. The applicant is either a registered
  `CandidateProfile` OR a guest (email + name + resume, no account). Holds pipeline stage, AI Match
  Score & category & factors, timestamps.
- **CompanyMember**: Associates a user (owner/HR) with a company for authorization.
- **ApplicationStageEvent**: Immutable record of each pipeline stage transition (drives status
  history, candidate notifications, and audit).
- **ApplicationNote**: HR-only internal note/comment attached to an application (FR-027).
- **SavedJob / SavedSearch**: Candidate bookmarks of vacancies and search queries.
- **Notification**: Message to a user about a status change or event.
- **ResponseTemplate**: Per-company customizable message templates (invite/reject/request info).
- **VacancyView**: Lightweight per-vacancy view event powering analytics (FR-029).
- **AuditLog**: Record of sensitive actions (verification, deletion, role changes, moderation).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A candidate can go from landing to submitted application in ≤ 5 steps and ≤ 2 minutes.
- **SC-002**: For a defined benchmark query set (a versioned fixture of ≥ 30 query→expected-role
  pairs covering the role taxonomy, e.g. "React"→Frontend/JavaScript Engineer roles), semantic
  search returns a relevant role in the top 5 results in ≥ 90% of cases, outperforming exact-keyword
  matching on the same fixture.
- **SC-003**: HR can reduce an applicant list to a reviewable shortlist using AI category filters,
  cutting items to review by ≥ 60% while retaining the top-fit candidates.
- **SC-004**: Rejecting a candidate takes exactly one click and sends the message automatically.
- **SC-005**: Public job/company pages meet all Core Web Vitals budgets (NFR-001) on mobile.
- **SC-006**: All public pages pass automated accessibility checks with zero WCAG 2.2 AA violations.
- **SC-007**: Job pages validate as JobPosting structured data with no errors in a schema validator.
- **SC-008**: Candidate-facing flows are 100% completable on a mobile viewport.
- **SC-009**: With AI services disabled, browse/search/apply/post still complete successfully.

## Assumptions

- Primary market and content language(s) are Moldova-relevant (Romanian, Russian, English); the MVP
  ships an English-first UI with i18n-ready structure. (Open question: launch languages.)
- The MVP builds on the existing stack (Laravel 12 + Inertia + React 19 + Tailwind v4 + Vite).
- Candidates can browse/search/apply without a monetary barrier at any point.
- Employer monetization (paid posts/plans) is out of MVP scope; the model is defined later.
- Interview scheduling in the HR pipeline is a lightweight status/action in MVP (no calendar sync).
- The exact AI architecture (embedding model, vector store, ranking) is proposed in `plan.md`; this
  spec only requires the behavior (semantic, explainable, degrades gracefully).
- Company verification is a manual/admin-assisted process in MVP.
- Competitor analysis (Rabota.md, LinkedIn Jobs, hh.ru) informs UX decisions and is captured as a
  supporting research doc; it is not itself a shipped software requirement.
