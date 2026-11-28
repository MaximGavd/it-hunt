# Regression Log: Pilot Job Search

Every finding diagnosed while verifying this spec, one section per finding, each carrying five
parts: **Symptom**, **Location**, **Reproduction**, **Impact**, **State**. The log is append-only —
an entry's state is updated by the change that resolves it and the entry itself is never deleted.

State vocabulary: `Open` — diagnosed, not yet fixed. `Resolved (<date>)` — fixed, with the change that
did it named. `Latent` — real but unreachable under the current configuration, with its trigger
stated. Entries below were diagnosed on 2026-11-27 against PHP 8.5 with `DB_CONNECTION=sqlite`.

## Finding 1 — Whole-token matching drops partial-word and prefix search

**Symptom**: A query that is only the start of a word no longer returns vacancies containing the
full word. `develop` does not match `developer`, `front` does not match `frontend`, `engineer` does
not match `engineering`, `type` does not match `typescript`. Before T001 the final decision was a
substring `str_contains` over title, skills, stack and description, so all of these matched.

**Location**: `app/Services/Search/SearchText.php` `match()` (equality or equal `base()` only) and
`app/Services/Search/SemanticSearch.php` `relevance()`, whose rows with `relevance` of 0 are now
filtered out after the SQL `LIKE` prefilter has already admitted them.

**Reproduction**: `php -d error_reporting=0 -r 'require "vendor/autoload.php"; use App\Services\Search\SearchText as S; echo S::match(S::tokens("Senior Developer"), "develop");'`
prints `0`. The same call with `developer` against `Senior Developer` prints `2`.

**Impact**: Applies to AC-5 ("existing ... search continue to work"). `spec.md` does not define
partial-word behaviour, and AC-1 (Java never aliases JavaScript) forbids plain substring matching, so
whether to keep a guarded prefix match is a product decision, not a defect the tester can settle. No
existing test covers it, which is why the suite passes. A related, smaller asymmetry: the SQL
prefilter uses `%term%`, so a plural or `js`-suffixed query (`developers`, `reactjs`) cannot admit a
vacancy that only says `developer` or `React`, although `match()` would score it as related; the
reverse direction (`react` finds `ReactJS`) works. Read from the code; not exercised against a
database by the tester.

**State**: Open

## Finding 3 — AC-5 visual and accessibility states not verified in Phase 4

**Symptom**: The focused search feature suite verifies guest search behavior, filters, and pagination,
but does not exercise rendered loading, empty, or error states at desktop and mobile sizes or inspect
their accessibility. Those portions of AC-5 therefore have no Phase 4 verification evidence.

**Location**: Public job search UI; this phase's test artifacts are limited to
`tests/Feature/SearchTest.php` and the spec folder does not include a `quickstart.md` with a browser
procedure.

**Reproduction**: `php artisan test --filter='SearchTest' tests/Feature/SearchTest.php` — `Tests: 17 deprecated (446 assertions)`; the suite has no rendered browser or accessibility assertions.

**Impact**: AC-5 includes accessible, responsive loading, empty, and error states. Phase 4's search
behavior evidence cannot establish those UI requirements.

**State**: Latent — would require a browser procedure and rendered-page verification; no failure in
those states was observed.

## Finding 2 — Phase 3 "How you fit the terms" card not rendered in a browser (BLOCKED step)

**Symptom**: The rendered vacancy page was not inspected as a guest or as a signed-in candidate, so the
card's visual hierarchy, responsive layout and screen-reader order are verified from code only. Read
from `resources/js/pages/vacancy.tsx`: a `section` labelled by its `h2`, one `h3` per group, a `ul`
of `li` rows, and group meaning carried by heading text ("Matches your profile", "Differs from your
profile", "Needs clarification"), not by colour. The card is omitted entirely when `conditions` is
`null` or yields no groups, so a guest sees no card and no empty placeholder.

**Location**: `resources/js/pages/vacancy.tsx` (`data-section="conditions"`), driven by
`resources/js/lib/vacancy-detail.ts` `conditionGroups()` and
`app/Http/Controllers/Candidate/VacancyController.php` `conditionsFor()`.

**Reproduction**: Running a local server against a scratch sqlite database (migrate, create a candidate
with a profile and a published vacancy, `php artisan serve`, then `playwright-cli -s=spec-tester`) was
denied by the sandbox on 2026-11-27, so the step could not be executed. `playwright-cli` 0.1.22 is
installed. Precondition to unblock: permission to run `php artisan migrate` and `php artisan serve`
against a throwaway `DB_DATABASE`, or a seeded dev database and a running server.

**Impact**: Applies to AC-4 (separation shown to the candidate) and the responsive and accessibility
half of AC-5. The data contract is covered by `tests/Feature/VacancyConditionsTest.php` (10 tests, 250
assertions, including a guest response that contains no candidate strings) and by the four
`conditionGroups` vitest cases; the visual result is not. Full `php artisan test` showed 92 passed and
341 deprecated (PHP 8.5 `PDO::MYSQL_ATTR_SSL_CA`), 0 failed; `npx vitest run` 317 passed; `npm run types`
9 errors; `npx eslint .` clean; `npm run format:check` 5 files, none of them changed by this phase;
`npm run build` succeeded.

**State**: Open
