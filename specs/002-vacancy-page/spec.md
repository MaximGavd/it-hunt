# Feature Specification: Vacancy Page (Talent & HR)

**Feature Branch**: `002-vacancy-page`

**Created**: 2026-07-14

**Status**: Draft

**Input**: Stakeholder "IT-Hunt — Vacancy Page Specification" (preserved in `source-brief.md`).

**Relationship to 001**: This feature refines and deepens the vacancy/apply/matching surfaces defined
in `specs/001-it-hunt-mvp/`. Where they overlap (apply flow, Match Score, HR pipeline), this spec is
the more detailed authority for the vacancy page; shared entities extend the 001 data model rather
than duplicating it.

## Overview

The vacancy page serves two roles on one surface. **Talent** see personalized "For You" vacancies
with a plain-language match explanation, salary shown in their preferred currency (converted from the
published currency with transparent, audited rounding), can wishlist and apply, and can propose an
expected salary. **HR/Employer** manage the vacancy, define automated candidate filters (with
AI-suggested filters they must approve), review ranked applicants with 0–100 Match Scores and
explanations, see how many Talent saved the vacancy (privacy-preserving), and decline with a
one-click action that sends a respectful, delayed next-day notification.

## Clarifications

### Session 2026-07-14

- Q: Should the vacancy-page apply flow support guest apply (per 001) or require a profile? → A: Support both — guests apply with email + CV (+ optional proposal) via a lighter review screen; logged-in Talent get the full pre-filled flow. Personalization/"For You" require login.
- Q: Which exchange rate should a displayed salary use? → A: Latest cached rate at view time; store the rate + timestamp used for that display.
- Q: Should AI Match Score weights be per-vacancy or fixed? → A: Global default weighting with an optional per-vacancy override.
- Q: May HR enable automatic rejection of candidates failing mandatory filters? → A: Off by default; HR opt-in per vacancy only. AI never auto-rejects otherwise.
- Q: Is LinkedIn profile import in the MVP? → A: LinkedIn login only in MVP; consented profile import deferred post-MVP.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Personalized "For You" vacancy with match explanation (Priority: P1)

A signed-in Talent user views a vacancy (or a recommendation section) and, when the recommender is
confident, sees a "For You" badge plus a truthful explanation of *why* it fits — built only from
their real profile data and the real vacancy requirements.

**Why this priority**: The personalized, explainable match is the core differentiator of the page.

**Independent Test**: With a seeded Talent profile (e.g., PHP/Laravel, 4 yrs, Middle) and a matching
vacancy, load the page and confirm the "For You" badge shows and the explanation lists only real
matched skills/experience/salary facts — no invented skills.

**Acceptance Scenarios**:

1. **Given** a Talent profile with sufficient signal and a strongly matching vacancy, **When** the
   page loads, **Then** a "For You" badge appears and an explanation lists concrete matches
   (e.g., "You match 8 of 10 required skills", experience, seniority fit, salary fit).
2. **Given** a weak or generic match, **When** the page loads, **Then** the "For You" badge does NOT
   appear.
3. **Given** the explanation is generated, **When** it renders, **Then** every stated skill/experience
   fact traces to actual profile and vacancy data (no hallucinated skills).

---

### User Story 2 - Salary shown in the Talent's preferred currency (Priority: P1)

A Talent user selects a preferred currency (MDL/EUR/USD). Vacancy salaries — fixed or a range — are
converted from the published currency and displayed with the approved rounding, the original value
shown as secondary info, and an "approximate conversion" disclaimer. The original salary/currency is
never mutated.

**Why this priority**: Transparent multi-currency salary is a distinctive, high-visibility feature and
touches every vacancy; correctness (rounding, range order, audit) is critical to trust.

**Independent Test**: Publish a vacancy at 40,000–45,000 MDL; set Talent currency to EUR; confirm the
page shows the converted, rounded range with original values and disclaimer, and the stored record
still holds the original MDL amounts plus the exchange rate/timestamp used.

**Acceptance Scenarios**:

1. **Given** a vacancy published in MDL and a Talent with EUR preference, **When** the page loads,
   **Then** salary is shown in EUR (converted + rounded) with the original MDL value as secondary
   text and an approximate-conversion disclaimer.
2. **Given** a converted value, **When** it is displayed, **Then** rounding follows the rule: if
   divisible by 25 keep it; else round to nearest 50; exact midpoints round up.
3. **Given** a salary range, **When** converted, **Then** min and max are rounded independently, order
   is preserved (rounded min never exceeds rounded max), and identical rounded bounds collapse to a
   single amount.
4. **Given** any conversion, **When** stored/read, **Then** original amount+currency, the exchange
   rate, its timestamp, and the salary period are preserved; the period is never changed by conversion.

---

### User Story 3 - HR defines automated candidate filters (with AI suggestions) (Priority: P1)

HR defines per-vacancy filters typed as Mandatory / Preferred / Optional / Disqualifying. On entering
a vacancy description, the system suggests filters (skills, seniority, min experience, languages,
possible disqualifiers) which HR must review and approve before publication.

**Why this priority**: Filters drive eligibility and Match Scores; nothing downstream (ranking,
grouping) is meaningful without them. AI-suggested-but-HR-approved is a core trust rule.

**Independent Test**: Enter a PHP/Laravel vacancy description, confirm suggested filters appear typed,
accept/edit some, and verify the vacancy cannot publish with unreviewed AI filters.

**Acceptance Scenarios**:

1. **Given** a vacancy description, **When** HR requests suggestions, **Then** typed filter
   suggestions appear (e.g., "PHP: Mandatory", "Docker: Preferred", "Min experience: 3 years").
2. **Given** AI-suggested filters, **When** HR publishes, **Then** publication requires HR to have
   reviewed/approved each AI filter; unreviewed AI filters block publish.
3. **Given** filters exist, **When** applied to a candidate, **Then** a missing Mandatory requirement
   strongly reduces eligibility while a missing Optional requirement does not block the application.

---

### User Story 4 - HR reviews ranked, scored, grouped applicants (Priority: P2)

HR sees applicants for a vacancy with a 0–100 Match Score and band, sorted (default: highest score
first), grouped by eligibility (Qualified / Potential Match / Needs Manual Review / Does Not Meet
Mandatory), each with an explanation of strengths and gaps. AI never auto-rejects without explicit HR
approval.

**Why this priority**: This is the HR productivity payoff; depends on filters (US3) and scoring.

**Independent Test**: Seed applicants of varied fit; confirm scores/bands, default sort by score,
eligibility grouping, and that non-matching applicants land in a reviewable group (not hidden/auto-rejected).

**Acceptance Scenarios**:

1. **Given** applicants, **When** HR opens the vacancy dashboard, **Then** each shows name, current
   role, Match Score (0–100) + category, experience, main technologies, salary expectation,
   application date, status, missing mandatory requirements, CV availability, and notes.
2. **Given** a Match Score, **When** HR opens it, **Then** an explanation lists strengths and missing
   items using real data (per the score bands in FR-140).
3. **Given** an applicant who fails mandatory filters, **When** processed, **Then** they are placed in
   a separate review group and remain manually reviewable — not auto-rejected unless HR enabled it.

---

### User Story 5 - Wishlist (save vacancies + HR count analytics) (Priority: P2)

Talent save vacancies from cards, detail pages, search, and recommendations, and manage them on a
dedicated wishlist page (search/sort/filter/remove/apply). HR see how many Talent saved a vacancy as a
count only; Talent identity is not revealed until a permitted action (e.g., applying).

**Independent Test**: Save a vacancy from a card and from the detail page; confirm it appears on the
wishlist page and the vacancy's HR view shows an incremented "Saved by N" count with no identities.

**Acceptance Scenarios**:

1. **Given** a vacancy, **When** Talent taps save (with saved/loading/error/keyboard/touch states),
   **Then** it is added to the wishlist and reflected in "saved" state.
2. **Given** saved vacancies, **When** Talent opens the wishlist page, **Then** they can sort (recently
   saved, best match, newest, highest salary, deadline), filter, remove, and apply.
3. **Given** N Talent saved a vacancy, **When** HR views it, **Then** HR sees "Saved by N" with no
   identities revealed until a permitted action occurs.

---

### User Story 6 - Talent salary proposal (Priority: P3)

Talent propose an expected salary (amount, currency, period, optional note) during application (or
before, if the employer enables it). The system classifies it against the published range and warns
if significantly outside, but still allows submission; HR see the proposal in the applicant view.

**Independent Test**: Submit a proposal above the vacancy range; confirm an "above range" status + a
non-blocking warning, and that HR sees the proposed salary.

**Acceptance Scenarios**:

1. **Given** a vacancy with a published range, **When** Talent submits a proposal, **Then** it is
   classified (within / below / above range / no published salary).
2. **Given** a proposal significantly outside the range, **When** submitting, **Then** Talent is warned
   but can still submit.
3. **Given** a submitted proposal, **When** HR opens the applicant, **Then** the proposed amount,
   currency, and period are visible.

---

### User Story 7 - One-click decline with delayed, respectful notification (Priority: P3)

HR decline an application in one click via a confirmation dialog (select reason, preview/edit message,
cancel). The candidate notification is sent the next calendar day at 10:00 in the Talent's local
timezone, via in-app/email/optional push, using respectful "employer/company" wording.

**Independent Test**: Decline an applicant, choose a reason, edit the message, confirm; verify the
notification is queued for next-day 10:00 Talent-local and uses approved wording.

**Acceptance Scenarios**:

1. **Given** an applicant, **When** HR clicks decline, **Then** a confirmation dialog lets HR pick a
   reason, preview/edit the message, or cancel — the action completes in one primary click.
2. **Given** a completed decline, **When** the notification is scheduled, **Then** it is queued for the
   next calendar day at 10:00 in the Talent's local timezone.
3. **Given** the message, **When** rendered, **Then** it uses "employer/recruiter/company name" wording
   and avoids phrasing like "Employee has viewed your CV…".

---

### User Story 8 - Social & email authentication with role selection (Priority: P2)

Users register/log in with Google, LinkedIn, or email+password via secure OAuth2/OIDC. On first social
login they choose "looking for a job" (Talent) or "hiring" (HR/Employer). LinkedIn data is imported
only with explicit consent.

**Independent Test**: Complete Google sign-in as a new user, pick "looking for a job", confirm a Talent
account is created and no unconsented LinkedIn data is imported.

**Acceptance Scenarios**:

1. **Given** a new user, **When** they sign in with Google/LinkedIn/email, **Then** an account is
   created via a secure OAuth2/OIDC flow with no social password stored.
2. **Given** first social login, **When** completed, **Then** the user selects Talent or HR, setting the
   initial role.
3. **Given** LinkedIn login, **When** data import is offered, **Then** nothing is imported/published
   without explicit user consent; accounts can be linked/unlinked.

---

### Edge Cases

- **Stale/missing exchange rate**: If no fresh rate is available, show the original currency and a clear
  "conversion unavailable" note rather than a wrong number.
- **Range collapses on rounding**: Rounded min == max → display a single amount (not a zero-width range).
- **Rounded min > max**: Must be prevented; clamp to preserve order.
- **Recommender low confidence**: No "For You" badge; page still renders fully.
- **AI explanation slow/unavailable**: Page renders without blocking; explanation loads async or is
  omitted with graceful text (never blocks initial render — see Performance).
- **Proposal with different currency/period than vacancy**: Normalize for comparison; never alter period.
- **Talent in unknown/absent timezone**: Fall back to a platform default timezone for the 10:00 send.
- **Candidate fails all mandatory filters**: Lands in "Does Not Meet Mandatory" group, still viewable.
- **Wishlist count privacy**: Never leak identities via analytics or ordering side-channels.
- **Duplicate save / rapid toggle**: Idempotent; final state reflects the last action.

## Requirements *(mandatory)*

### Functional Requirements — Talent / Personalization

- **FR-100**: System MUST compute personalized vacancy relevance from the Talent's profile signals
  (skills, technologies, years, seniority, previous roles, preferred titles, salary expectations, work
  format, location, languages, saved vacancies, prior applications, search behavior, explicit prefs).
- **FR-101**: System MUST show a "For You" badge only when recommender confidence is sufficient; it
  MUST NOT show for weak/generic matches.
- **FR-102**: System MUST show a match explanation built ONLY from real profile and vacancy data; it
  MUST NOT invent skills or experience.

### Functional Requirements — Salary Currency & Display

- **FR-110**: Talent MUST be able to select a preferred currency (MDL, EUR, USD), stored on the profile.
- **FR-111**: System MUST display vacancy salaries converted to the Talent's preferred currency, with
  the original amount+currency shown as secondary information and an "approximate conversion" disclaimer.
- **FR-112**: System MUST convert using `converted = original × rate`, using the **latest cached rate at
  view time**, and MUST store the rate used and its timestamp for that display; the original salary and
  currency MUST remain the authoritative, unmodified value.
- **FR-113**: Exchange rates MUST come from a reliable source, refresh automatically, and be cached.
- **FR-114**: Display rounding MUST follow: (1) if divisible by 25, keep; (2) else round to nearest 50;
  (3) exact midpoints round up. This MUST be implemented in ONE centralized salary-formatting service.
- **FR-115**: For ranges, min and max MUST be rounded independently, order preserved (rounded min ≤
  rounded max), and identical rounded bounds MUST collapse to a single displayed amount.
- **FR-116**: System MUST support salary periods (per hour/month/year/project); conversion MUST NOT
  change the period.
- **FR-117**: Conversion details (rate, timestamp, original values) MUST be retained for audit/debug.

### Functional Requirements — Wishlist

- **FR-120**: Talent MUST be able to save/remove a vacancy from cards, detail pages, search results, and
  recommendation sections, with saved/loading/error states and keyboard + touch support.
- **FR-121**: Talent MUST have a wishlist page supporting search, sort (recently saved, best match,
  newest, highest salary, deadline), filter, remove, apply, and viewing expired vacancies / salary
  updates / application status.
- **FR-122**: HR MUST see a wishlist count per vacancy ("Saved by N"); identities MUST remain hidden
  until a permitted action (e.g., the Talent applies or enables profile visibility).

### Functional Requirements — Salary Proposal & Apply

- **FR-130**: Talent MUST be able to submit a salary proposal (amount, currency, period, optional note)
  during application, and before application if the employer enables it.
- **FR-131**: System MUST classify a proposal vs. the published range (within / below / above / no
  published salary), MAY warn when significantly outside, but MUST still allow submission.
- **FR-132**: HR MUST see the applicant's proposed salary in the applicant view.
- **FR-133**: The vacancy page MUST support BOTH apply paths (reconciles with 001 guest apply):
  (a) **logged-in Talent** apply using existing profile, uploaded CV, or saved CV, with optional cover
  message and salary proposal, WITHOUT re-entering stored profile data; (b) **guests** apply with
  email + CV (+ optional cover message and salary proposal), no account required. Personalization and
  the "For You" badge (FR-100/FR-101) require login and do not apply to guests.
- **FR-134**: Before submission, system MUST show a review screen: for logged-in Talent (selected CV,
  contact info, salary proposal, optional message, vacancy title, company name); for guests a lighter
  screen (email, uploaded CV, optional proposal/message, vacancy title, company name).

### Functional Requirements — HR Vacancy Management & Filters

- **FR-140**: Each applicant MUST receive a Match Score 0–100 mapped to bands: 90–100 Excellent, 80–89
  Strong, 70–79 Good, 55–69 Potential, 40–54 Weak, 0–39 Does Not Meet Requirements; considering required
  skills, experience, seniority, stack, languages, work format, location, salary compatibility, optional
  skills, and vacancy filters. Scoring MUST use a platform-wide **global default weighting**, with an
  **optional per-vacancy weights override** HR may set. The score MUST NOT be treated as a final
  hiring decision.
- **FR-141**: HR MUST be able to create, edit, publish/unpublish, pause applications, archive, duplicate,
  close a vacancy, and review engagement analytics.
- **FR-142**: HR MUST be able to define per-vacancy filters across the listed categories, each typed as
  Mandatory / Preferred / Optional / Disqualifying.
- **FR-143**: System MUST suggest filters from the vacancy description; HR MUST review and approve all
  AI-generated filters before publication (accept all/individually, edit, remove, add custom).
- **FR-144**: A missing Mandatory requirement MUST strongly affect eligibility; a missing Optional
  requirement MUST NOT block the application.

### Functional Requirements — Applicant Management & Decisions

- **FR-150**: Eligible applicants (passing required filters) MUST appear in the HR list with CV visible
  to authorized HR, a Match Score, and ranking among applicants.
- **FR-151**: Non-matching applicants MUST be placed in a separate review group (Qualified / Potential
  Match / Needs Manual Review / Does Not Meet Mandatory), remain manually reviewable, and MUST NOT be
  auto-rejected by AI. Automatic rejection MUST be **off by default** and available only as an explicit
  per-vacancy HR opt-in. AI supports, never finalizes, decisions.
- **FR-152**: HR dashboard MUST show per applicant: name, current role, Match Score + category,
  experience, main technologies, salary expectation, application date, status, missing mandatory
  requirements, CV availability, recruiter notes.
- **FR-153**: Application status MUST support: New, Under Review, Shortlisted, Interview Requested,
  Interview Scheduled, Offer, Hired, Declined, Withdrawn.
- **FR-154**: HR MUST be able to sort applicants by Match Score (default: highest first), application
  date, experience, salary expectation, required-skill coverage, seniority, and status.
- **FR-155**: HR MUST be able to decline via a one-click action with a confirmation dialog allowing
  reason selection, message preview/edit, and cancel.
- **FR-156**: On decline, system MUST queue a candidate notification for the next calendar day at 10:00
  in the Talent's local timezone, deliverable via in-app, email, and optional push, using respectful
  "employer/recruiter/company" wording (avoiding disallowed phrasing).

### Functional Requirements — HR Analytics

- **FR-160**: HR MUST be able to view per-vacancy analytics: views, unique visitors, wishlist count,
  application count, qualified applicant count, interview invitation count, decline count, average Match
  Score, average salary expectation, application conversion rate, time to first application, time to
  shortlist. Analytics MUST NOT expose private Talent data without permission.

### Functional Requirements — Authentication & Security

- **FR-170**: Users MUST be able to register/log in with Google, LinkedIn, and email+password using
  secure OAuth2/OpenID Connect; social passwords MUST NEVER be stored.
- **FR-171**: On first social login, users MUST select Talent or HR/Employer, setting the initial role.
- **FR-172**: In MVP, LinkedIn is used for **login/sign-up only**; consented LinkedIn profile import is
  deferred post-MVP. Any Google/LinkedIn data MUST be imported only with explicit user consent; accounts
  MUST be linkable/unlinkable.
- **FR-173**: Employer accounts MUST require additional verification; access to candidate CVs MUST be
  logged and restricted to authorized HR via role-based access control.
- **FR-174**: Talent MUST be able to delete their data; deletion MUST also remove related embeddings and
  AI-generated profile data (GDPR).

### Non-Functional Requirements

- **NFR-100 (Performance)**: Server-render important vacancy content; do NOT block initial render with AI
  explanations; lazy-load secondary analytics; cache exchange rates and (where appropriate) Match Score
  calculations; parse CVs asynchronously; paginate/virtualize applicant lists; minimize third-party auth
  scripts; avoid layout shift. Targets: LCP < 2.5s, INP < 200ms, CLS < 0.1, search/filtering < 1s where
  possible. (Public pages still meet the stricter 001 budget of LCP < 2.0s.)
- **NFR-101 (Accessibility)**: WCAG 2.2 AA — keyboard-accessible actions, visible focus, screen-reader
  labels, accessible salary info / wishlist buttons / applicant tables, clear errors, touch-friendly
  controls, reduced-motion, sufficient contrast.
- **NFR-102 (Privacy)**: Wishlist and analytics MUST not reveal Talent identity without a permitted
  action; CV access is logged; embeddings/AI profile data are deletable (GDPR).
- **NFR-103 (AI governance)**: AI suggests filters and scores but MUST NOT make final eligibility/hiring
  decisions without explicit HR approval; explanations MUST be grounded in real data.

### Key Entities *(extends the 001 data model)*

- **UserPreference / CandidateProfile (extended)**: `preferred_currency` (MDL/EUR/USD), preferred
  titles, work format, locations, languages, explicit preferences, search-behavior signals.
- **ExchangeRate**: `base_currency`, `quote_currency`, `rate`, `fetched_at`, `source`; cached and
  refreshed; referenced by conversions for audit.
- **Vacancy (extended)**: original salary fields (`amount` or `min`/`max`), `currency`, `period`
  (hour/month/year/project), fixed-vs-range flag; management states (published/unpublished/paused/
  archived/closed); optional `match_score_weights` (per-vacancy override of the global default);
  `auto_reject_enabled` (default false — HR opt-in per FR-151).
- **VacancyFilter**: `vacancy_id`, `category`, `value`, `type` (mandatory/preferred/optional/
  disqualifying), `source` (hr/ai), `approved_by`, `approved_at`.
- **WishlistItem**: `talent_id`, `vacancy_id`, `created_at` (drives wishlist + "Saved by N").
- **SalaryProposal**: `application_id` (or pre-application link), `amount`, `currency`, `period`,
  `note`, `range_status` (within/below/above/none).
- **Application (extended)**: eligibility group, missing-mandatory list, status (per FR-153), recruiter
  notes; Match Score/band/explanation (shared with 001).
- **DeclineNotification**: `application_id`, `reason`, `message`, `scheduled_send_at` (next-day 10:00
  Talent-local), `channels`, `sent_at`.
- **VacancyAnalytics / VacancyView**: view/visitor/wishlist/application/qualified/interview/decline
  counts, averages, conversion rate, timing metrics.
- **SocialAccount**: `user_id`, `provider` (google/linkedin), `provider_id`, linked/unlinked state (no
  stored password), consented-import flags.
- **CvAccessLog**: `hr_user_id`, `application_id`/`cv_id`, `accessed_at` (audit).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-100**: The "For You" badge appears only when recommender confidence ≥ the configured threshold;
  in a labeled test set it never appears on matches classified weak/generic.
- **SC-101**: Every match-explanation line is traceable to real profile+vacancy data in 100% of test
  cases (zero hallucinated skills/experience).
- **SC-102**: For the six documented rounding examples (2,320→2,300; 2,340→2,350; 2,325→2,325;
  2,350→2,350; 2,370→2,350; 2,380→2,400) the centralized formatter returns the expected value for 100%.
- **SC-103**: For any converted range, rounded min ≤ rounded max in 100% of cases, and identical bounds
  render as a single amount.
- **SC-104**: The original salary amount, currency, period, and the exchange rate+timestamp are
  retrievable for every displayed conversion (audit).
- **SC-105**: Saving/removing a vacancy reflects the new state in ≤ 1s and is idempotent under rapid toggling.
- **SC-106**: HR wishlist analytics reveal a count only; no Talent identity is derivable until a
  permitted action (verified by an access test).
- **SC-107**: A publish attempt with unreviewed AI-generated filters is blocked until HR approves them.
- **SC-108**: Applicants who fail mandatory filters are never auto-rejected without an explicit HR
  setting; they remain visible in a review group.
- **SC-109**: Match Scores map to the exact bands in FR-140 for all boundary values (39/40, 54/55,
  69/70, 79/80, 89/90).
- **SC-110**: A decline produces a notification scheduled for the next calendar day at 10:00 in the
  Talent's local timezone, using approved wording (no disallowed phrasing).
- **SC-111**: Google, LinkedIn, and email auth each complete account creation and login; no social
  password is stored; no LinkedIn data is imported without consent.
- **SC-112**: Vacancy page meets NFR-100 performance targets on mobile; AI explanation never blocks
  initial render.

## Assumptions

- This feature builds on 001's stack, auth (Fortify/Sanctum + social providers), and Match Score engine.
- "For You" personalization reuses the 001 embedding/matching layer; confidence threshold is configurable.
- Salary conversion uses the latest cached rate at display time (Clarifications 2026-07-14); original
  values are the source of truth and the display rate+timestamp are stored.
- The rounding rule (25/50) is applied uniformly across MDL/EUR/USD (see Open Questions re: correctness).
- Delayed decline defaults to next-calendar-day 10:00 Talent-local (see Open Questions re: exact 24h).
- Social OAuth is handled via a provider/library integrated into Laravel; exact provider TBD (Open Q).

## Open Questions

**Resolved in Clarifications (2026-07-14)**: apply flow (both guest + profile), conversion rate timing
(latest at view), Match Score weights (global default + per-vacancy override), automatic rejection
(off by default, HR opt-in), LinkedIn (login only in MVP).

**Remaining — to resolve before /spec-implement (implementation-level):**

- Which exchange-rate provider, and refresh cadence? (integration choice)
- Which auth provider/library manages Google & LinkedIn OAuth? (e.g., Socialite)
- Is the 25/50 rounding rule intended for all three currencies uniformly? (verified self-consistent; confirm intent)
- Are Talent salary proposals visible before or after HR opens the CV? (UX/privacy default: with the application)
- Should Talent see the rejection reason? (UX/privacy — default: no, only the respectful message)
- Decline exactly 24h later vs. next calendar day at 10:00 local? (spec assumes next-day 10:00 local)
- Always show the original salary alongside the converted value? (spec assumes yes)
- HR sees only wishlist count, or also anonymized Talent info? (spec assumes count-only per privacy)
