# Phase 0 Research: Vacancy Page

Decisions and rationale for the vacancy page, building on 001 and the 2026-07-14 clarifications.

## 1. Salary rounding — single source of truth

**Decision**: Implement rounding in ONE `SalaryFormatter::round()` (FR-114). Rule:
1. If value divisible by 25 → keep.
2. Else round to nearest multiple of 50.
3. Exact midpoint → round up.

Verified against all six spec examples:

| Input | ÷25? | Nearest 50 | Output | Matches spec |
|------:|:----:|:----------:|-------:|:------------:|
| 2,320 | no  | 2,300 | 2,300 | ✅ |
| 2,340 | no  | 2,350 | 2,350 | ✅ |
| 2,325 | yes | —     | 2,325 | ✅ |
| 2,350 | yes | —     | 2,350 | ✅ |
| 2,370 | no  | 2,350 | 2,350 | ✅ |
| 2,380 | no  | 2,400 | 2,400 | ✅ |

A true non-÷25 midpoint of a 50-band is always 25 away from both bounds → itself ÷25, so rule 1
catches it and rule 3 rarely fires. Locked as a unit-test fixture (spec SC-102).

**Rejected**: per-caller rounding (drifts, untestable); rounding to 25 always (contradicts examples).

## 2. Exchange-rate source & timing

**Decision**: A configurable rate provider (`config/currency.php`) fetched by a scheduled
`RefreshExchangeRates` job, cached (Redis), and stored in `exchange_rates` with `fetched_at` + source.
Display converts at the **latest cached rate at view time** (clarification 2) and records the rate +
timestamp used for that display. Original amount/currency/period are immutable (FR-112/116/117).

**Open (plan/impl)**: exact provider (e.g., ECB reference rates, exchangerate.host, or a paid feed) and
refresh cadence (candidate: hourly). Deferred — swappable behind a `RateProvider` interface.

**Rejected**: publication-time freeze (drifts from reality; clarification chose latest); no storage
(fails audit FR-117).

## 3. "For You" recommendation & grounded explanation

**Decision**: Reuse 001's embedding/matching layer. A `Recommendation` service scores vacancy↔profile
similarity; the "For You" badge shows only above a configurable confidence threshold (FR-101). The
explanation is built by `MatchExplanationBuilder` from the *intersection of real profile skills and
real vacancy requirements* — the LLM may phrase it, but every asserted fact is derived from stored
data, never generated (FR-102, SC-101). Requires login (guests get no personalization, clarification 1).

**Rejected**: free-form LLM explanations (risk of hallucinated skills — violates FR-102).

## 4. Match Score weighting

**Decision**: A global default weight vector (config) over the FR-140 factors, with an optional
per-vacancy `match_score_weights` override (clarification 3) resolved at scoring time. Scores map to
the exact bands in FR-140; boundary behavior fixed by SC-109 tests.

**Rejected**: fixed-only (inflexible); always-per-vacancy (HR burden, incomparable scores).

## 5. Automated filters & eligibility (AI-suggested, HR-approved)

**Decision**: `FilterSuggester` proposes typed filters (mandatory/preferred/optional/disqualifying)
from the vacancy description; each carries `source=ai` and requires HR approval before the vacancy can
publish (FR-143, SC-107). Eligibility grouping (Qualified / Potential / Needs Manual Review / Does Not
Meet Mandatory) is computed from mandatory-filter coverage. **Automatic rejection is off by default**,
enabled only per-vacancy by HR (`auto_reject_enabled`, clarification 4 + FR-151, SC-108).

**Rejected**: auto-applying AI filters (violates HR-approval rule); AI auto-reject on by default
(violates constitution Principle I and clarification 4).

## 6. Delayed decline notification

**Decision**: On decline, create a `decline_notifications` row with `scheduled_send_at` = next
calendar day 10:00 in the Talent's local timezone (fallback: platform default tz). Laravel's scheduler
dispatches due notifications across in-app/email/optional push. Message uses approved
"employer/recruiter/company" wording; disallowed phrasing is forbidden (FR-156, SC-110).

**Rejected**: immediate send (violates delayed-notification UX); cron-per-user (unscalable — one
scheduler sweep queries due rows).

## 7. Authentication (Google / LinkedIn / email)

**Decision**: Laravel Socialite for Google + LinkedIn OAuth2/OIDC; email+password via existing
Fortify. No social passwords stored; accounts linkable/unlinkable via `social_accounts`. First social
login routes to a role-selection screen (Talent vs HR, FR-171). **LinkedIn is login-only in MVP**;
consented profile import is deferred (clarification 5).

**Open (impl)**: confirm Socialite is the chosen library and LinkedIn OIDC scopes.

**Rejected**: hand-rolled OAuth (security risk); auto-importing LinkedIn data (consent + scope creep).

## 8. Privacy: wishlist counts & CV access

**Decision**: HR sees `Saved by N` (count only); Talent identity is revealed only after a permitted
action (apply / enable visibility) — enforced at the query/policy layer, not just the UI (FR-122,
NFR-102, SC-106). All CV opens write a `cv_access_logs` row (FR-173). GDPR deletion removes embeddings
and AI-derived data (FR-174).

**Rejected**: exposing saver lists to HR (privacy violation); UI-only hiding (leaks via API).

## Remaining implementation-level questions (carried to plan/impl)
- Rate provider + refresh cadence; OAuth library confirmation (Socialite) + LinkedIn scopes.
- Salary-proposal visibility timing; whether Talent sees rejection reason; original-salary always shown.
- Rounding intent across all three currencies (verified consistent; confirm business intent).
