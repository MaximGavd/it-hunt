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
