# Quickstart: redesign match explanations

## Prerequisites

`composer install`, a working PHPUnit setup (in-memory SQLite). No browser needed.

## Run

```bash
php artisan test --filter=MatchExplainer
php artisan test --filter=MatchProps
php artisan test --filter=TopMatches
composer test
```

## Verify (maps to Success Criteria)

1. `MatchExplainerTest` builds the React, TypeScript, GraphQL case and asserts `matched`, `missing` and that the reason names GraphQL (SC-801).
2. The same test calls the explainer twice and asserts equal strings (SC-802).
3. `MatchPropsTest` requests `/jobs` as a candidate with a profile and as a guest and asserts `match` presence and `null` on every result (SC-803).
4. `MatchPropsTest` requests `/jobs/{slug}` the same way (SC-804).
5. `TopMatchesTest` seeds 600 published vacancies, asserts at most 3 results, order by score, and that the matcher is called at most 500 times (SC-805).
6. `MatchPropsTest` loads the pipeline for a vacancy and asserts every applicant has a `reason` and the matcher is never called (SC-806).
7. `MatchPropsTest` binds a matcher that throws, requests `/jobs`, asserts status 200, `match: null` and a logged error (SC-807).
