# Quickstart: a candidate can prefer several work types

## Run

```bash
php artisan test --filter=CandidateProfileContract
php artisan test --filter=CandidateWorkTypesMigration
php artisan test --filter=ProfileStrength
php artisan test --filter=MatchProps
composer test
```

## Verify (maps to Success Criteria)

1. `CandidateProfileContractTest` saves `["remote","hybrid"]` and asserts the stored and returned value; saves all three; saves `[]` (SC-901).
2. The same test posts `["moon"]`, a duplicate and four values and asserts the errors (SC-902).
3. `CandidateWorkTypesMigrationTest` creates a profile row with the old `work_type`, runs the backfill and asserts `work_types` (SC-903).
4. `ProfileStrengthTest` asserts the work-type step with and without `work_types` (SC-904).
5. `MatchPropsTest` asserts `matching_on.work_types` and no `work_type` (SC-905).
6. Browser (tester, `playwright-cli -s=spec-tester`): sign in as a seeded candidate, open `/profile`, press all three work-type buttons, assert all three `aria-pressed="true"`, save, reload, assert they persist; compare with `docs/design-reference/boards/Profile.dc.html` (SC-906).
