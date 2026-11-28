# Regression Log: Redesign match backend

Every finding recorded while testing this spec, one section per finding, each carrying five parts:
**Symptom**, **Location**, **Reproduction**, **Impact**, **State**. The log is append-only — an
entry's state is updated by the change that resolves it and the entry itself is never deleted.

State vocabulary: `Open` — diagnosed, not yet fixed. `Resolved (<date>)` — fixed, with the change that
did it named. `Latent` — real but unreachable under the current configuration, with its trigger
stated. Phase 2 was tested on 2026-11-26.

## Finding 1 — Phase 2 test run not executed by the tester (SC-803, SC-804, SC-805, SC-807)

**Symptom**: The tester could not run `php artisan test --filter=MatchProps`, `--filter=TopMatches`,
`--filter=MatchExplainer` or `composer test`. The Bash tool was denied by the permission system, so no
test output exists for Phase 2. SC-803, SC-804, SC-805 and SC-807 are `BLOCKED`, not passed.

**Location**: the tester environment, not application code. A static read of
`app/Http/Controllers/Candidate/SearchController.php`, `app/Http/Controllers/Candidate/VacancyController.php`,
`app/Services/Ai/TopMatches.php`, `app/Services/Ai/MatchResult.php`,
`tests/Feature/MatchPropsTest.php` and `tests/Feature/TopMatchesTest.php` found the code and the tests
consistent with FR-803, FR-804, FR-805, FR-807 and NFR-801.

**Reproduction**: run the quickstart `## Run` fence — `php artisan test --filter=MatchProps`,
`php artisan test --filter=TopMatches`, `php artisan test --filter=MatchExplainer`, `composer test` —
in a session where Bash is permitted, and record the output.

**Impact**: Phase 2 has no executed evidence, so it cannot be reported green.

**State**: Resolved (2026-11-26) — a re-dispatched tester ran the quickstart commands with Bash permitted:
`php artisan test --filter=MatchProps` (10 tests, 186 assertions, no failures), `--filter=TopMatches`
(5 tests, 14 assertions, no failures), `--filter=MatchExplainer` (10 passed, 39 assertions) and
`composer test` (231 deprecated, 84 passed, 2295 assertions, no failed test). The "deprecated" status is
the local PHP 8.5 `PDO::MYSQL_ATTR_SSL_CA` notice from `vendor/laravel/framework/config/database.php`,
which is pre-existing and not a test failure.

## Finding 2 — Cards past the 20th on a larger page get no match (SC-803, NFR-801)

**Symptom**: `/jobs?per_page=50` returns up to 50 cards, but only the first 20 are scored, so cards 21 to
50 carry `match: null` for a signed-in candidate with a profile. At the default `per_page` of 20 every
card carries a match.

**Location**: `app/Http/Controllers/Candidate/SearchController.php` — `matchesFor()` slices the page ids
with `array_slice($ids, 0, self::MAX_SCORED)`, where `MAX_SCORED` is 20, while `$perPage` is clamped to
`min(50, max(5, ...))`.

**Reproduction**: sign in as a candidate with a profile, create more than 20 published vacancies, request
`/jobs?per_page=50`, and read `results[20].match`. It is `null`. The default request `/jobs` returns 20
results, all with a `match` array (`MatchPropsTest` asserts 20 results and 20 matcher calls).

**Impact**: none at the default page size, so SC-803 passes. The cut-off follows NFR-801 ("scores at most
20 vacancies"), but FR-803 reads "every result", so the two requirements disagree for a larger page. The
UI must treat a `null` match as "no score" for those cards. A product decision, not a defect in the
default path.

**State**: Latent — reachable only when a client sends `per_page` above 20 (the front end sends the default).
