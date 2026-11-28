# Pilot profile privacy regression findings

Each finding records **Symptom**, **Location**, **Reproduction**, **Impact**, and **State**.
These findings cover Phase 2 (T002/T003); the lean spec has no SC identifiers or quickstart.

## Finding 1 — Discovery and sourcing invitation gates are not wired

**Symptom**: The profile preferences are saved and `DiscoveryProfile` can calculate availability and company visibility, but there is no employer discovery endpoint or sourcing-invitation creation path that applies those checks. The existing application invitation flow is outside this behavior and was not changed.

**Location**: `app/Services/Profile/DiscoveryProfile.php`; `app/Http/Controllers/Candidate/ProfileController.php`; `routes/`.

**Reproduction**: `rg -n "discovery|invite|invitation" routes app/Http/Controllers/Employer app/Http/Controllers/Candidate` prints only candidate profile preference and preview references; it finds no discovery or employer invitation route/controller.

**Impact**: AC-1 and AC-2 cannot be verified for search visibility or prevention of new invitations. The two-week pause, opt-in, and company exclusion checks are not yet enforced at a discovery/invitation boundary. AC-5 also lacks invitation authorization/race coverage.

**State**: Open — blocked by the absent discovery/sourcing-invitation feature and unresolved relationship to the existing application invitation action.

## Finding 2 — Salary amount can be saved without explicit terms

**Symptom**: `salary_min`/`salary_max`, currency, period, and gross/net basis are validated independently as nullable fields. A non-null salary amount can therefore be stored with currency, period, or basis unknown.

**Location**: `app/Http/Controllers/Candidate/ProfileController.php` update validation rules.

**Reproduction**: `sed -n '74,92p' app/Http/Controllers/Candidate/ProfileController.php` shows nullable rules for `salary_min`, `salary_max`, `salary_currency`, `salary_period`, and `salary_basis`, with no conditional rule requiring the three terms when an amount is present. The passing test only submits a complete EUR/month/net salary.

**Impact**: AC-3's explicit currency, pay period, and gross/net basis are not enforced for a specified salary amount; such an incomplete amount can be included in `DiscoveryProfile::for()`.

**State**: Open — criterion is not met for incomplete salary values.

## Finding 3 — Discovery response and browser accessibility remain unverified

**Symptom**: The candidate page preview is built from the structured-only `DiscoveryProfile::for()` serializer, and the automated test checks that identifying fields are absent from the preview payload. No employer discovery response exists to verify against that serializer. Browser interaction and accessibility were not tested because Playwright MCP is unavailable in this environment.

**Location**: `app/Services/Profile/DiscoveryProfile.php`; `app/Http/Controllers/Candidate/ProfileController.php`; `resources/js/pages/candidate/profile.tsx`.

**Reproduction**: `php artisan test tests/Feature/CandidateProfileContractTest.php tests/Feature/CandidateDiscoveryPreferencesTest.php` passes 23 tests / 151 assertions, including the candidate preview allowlist assertions. There is no `quickstart.md`; no browser test was run.

**Impact**: AC-4 is only partially evidenced: preview privacy is tested, but an employer discovery response cannot be inspected. T003's browser accessibility verification is BLOCKED; no browser pass is claimed.

**State**: Latent — the discovery-response check becomes reachable when an employer discovery endpoint exists; browser accessibility evidence requires an available Playwright MCP/browser.

## Finding 4 — Invitation race coverage is absent

**Symptom**: Tests cover duplicate candidate profiles and duplicate exclusion rows, but no test exercises a race between discovery/invitation creation and a pause or company exclusion. There is no invitation creation path in this phase's implementation.

**Location**: `tests/Feature/CandidateDiscoveryPreferencesTest.php`; `app/Services/Profile/DiscoveryProfile.php`.

**Reproduction**: `rg -n "race|concurrent|invitation|invite|excluded|duplicate" tests/Feature/CandidateDiscoveryPreferencesTest.php` shows duplicate profile/exclusion cases and no concurrent invitation case.

**Impact**: AC-5's race coverage for discovery/invitation authorization is not established. The existing-application preservation test and deletion cascade test do pass in the automated suite.

**State**: Open — blocked by the absent discovery/invitation operation whose race behavior must be tested.

## Finding 5 — Salary terms remediation verified

**Symptom**: The incomplete salary state recorded in Finding 2 was fixed in the remediation round.

**Location**: `app/Http/Controllers/Candidate/ProfileController.php`; `tests/Feature/CandidateDiscoveryPreferencesTest.php`.

**Reproduction**: `php artisan test tests/Feature/CandidateProfileContractTest.php tests/Feature/CandidateDiscoveryPreferencesTest.php` — exit 0; 25 tests, 162 assertions. This includes `test_candidate_must_provide_salary_terms_when_a_salary_amount_is_set` and `test_candidate_can_leave_salary_unknown_when_no_salary_amount_is_set`. The validation requires currency, period, and basis with `required_with:salary_min,salary_max`.

**Impact**: AC-3's salary-term requirement and preservation of unknown salary values are verified.

**State**: Resolved (2026-11-28) — conditional validation and regression tests cover the incomplete-terms and unknown-salary cases.

## Finding 6 — Saving profile preferences renewed an active pause

**Symptom**: Saving another profile field while a two-week discovery pause was active moved the pause expiry forward by another 14 days.

**Location**: `app/Http/Controllers/Candidate/ProfileController.php`; `tests/Feature/CandidateDiscoveryPreferencesTest.php`.

**Reproduction**: `DB_CONNECTION=sqlite DB_DATABASE=:memory: php artisan test tests/Feature/CandidateDiscoveryPreferencesTest.php --filter='saving_other_profile_preferences_does_not_extend_an_active_pause'` — 1 test, 3 assertions passed. The test starts a pause, advances three days, saves a headline while the pause remains selected, and asserts the original expiry is unchanged.

**Impact**: Routine profile edits could silently extend the approved two-week pause, delaying discovery resumption beyond the selected interval.

**State**: Resolved (2026-11-28) — profile saves now preserve an already-future pause expiry; only a new/expired pause starts a new 14-day interval.
