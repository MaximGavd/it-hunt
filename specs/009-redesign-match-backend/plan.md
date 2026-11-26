# Plan: redesign match explanations (backend)

**Branch**: `009-redesign-match-backend` | **Spec**: [spec.md](./spec.md)

## Technical Context

Laravel on PHP 8.4, Inertia, PHPUnit. Existing: `App\Services\Ai\AiMatchingService`, `FallbackMatcher`,
`MatchResult`, `App\Services\Search\SemanticSearch`, `ApplicationPolicy`. Tests use the in-memory SQLite
database and `tests/Concerns/BuildsHiringScenario.php`.

**Structure Decision**: extend `MatchResult`, add two services next to it, and pass a `match` prop from
the existing controllers. No migration, no route change, no new table.

## Constitution Check

| Principle | Status |
|---|---|
| I AI-first, explainable, graceful fallback | Met: every score gets a reason; failure yields `null`, never an error page |
| V Security and privacy | Met: in-process, no outbound call, `match` is null for anyone but the signed-in candidate |
| II Performance | Met by NFR-801: 20 scores per page, eager loading |

### Source Code

```text
app/Services/Ai/MatchResult.php        # + reason, matched, missing
app/Services/Ai/FallbackMatcher.php    # fills matched and missing
app/Services/Ai/MatchExplainer.php     # new: builds the reason
app/Services/Ai/TopMatches.php         # new
app/Http/Controllers/Candidate/SearchController.php
app/Http/Controllers/Candidate/VacancyController.php
app/Http/Controllers/Hr/PipelineController.php
tests/Unit/MatchExplainerTest.php
tests/Feature/MatchPropsTest.php
tests/Feature/TopMatchesTest.php
```
