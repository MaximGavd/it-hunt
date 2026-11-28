# Plan: a candidate can prefer several work types

**Branch**: `025-multi-work-type` | **Spec**: [spec.md](./spec.md)

## Technical Context

Laravel on PHP 8.4, Inertia, React, PHPUnit (in-memory SQLite). Existing: `App\Models\CandidateProfile`
(`work_type` string), `Candidate\ProfileController`, `Candidate\SearchController` ("Matching on" builder),
`resources/js/pages/candidate/profile.tsx`, `resources/js/lib/profile-board.ts` (strength steps),
`database/seeders/DemoDataSeeder.php`.

**Structure Decision**: add one JSON column, keep the old column untouched, change the profile contract and
its three readers. A vacancy keeps its single `work_type`.

## Constitution Check

| Principle | Status |
|---|---|
| Data model change | Reversible migration, backfill, old column kept |
| V Security and privacy | Met: validated enum values only, own profile only |

### Source Code

```text
database/migrations/<date>_add_work_types_to_candidate_profiles.php   # new, backfills
app/Models/CandidateProfile.php                 # cast work_types to array
app/Http/Controllers/Candidate/ProfileController.php
app/Http/Controllers/Candidate/SearchController.php   # matching-on carries work_types
database/seeders/DemoDataSeeder.php             # a profile with two work types
resources/js/pages/candidate/profile.tsx        # multi-toggle (FR-907)
resources/js/lib/profile-board.ts               # strength uses work_types
tests/Feature/CandidateProfileContractTest.php  # updated
tests/Feature/MatchPropsTest.php                # matching-on shape
tests/Unit/ProfileStrengthTest.php
tests/Feature/CandidateWorkTypesMigrationTest.php   # new
```
