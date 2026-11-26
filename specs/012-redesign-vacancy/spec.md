# Redesign: Vacancy

**Slice**: 012-redesign-vacancy | **Tier**: single | **Depends on**: 006, 007, 008, 009
**Source**: board "Vacancy" (candidate view and guest view)

## Page card

    PAGE        Vacancy (resources/js/pages/vacancy.tsx, Candidate/VacancyController.php, ApplicationController.php)
    BOARDS      Vacancy (candidate), Vacancy (guest, via its `viewer` setting)
    STATES      signed-in candidate; guest; employer viewer; already applied; closed vacancy
    COMPONENTS  MatchRing, FactorBars, MatchBadge, Button cta, VacancySalary
    KEEP        apply flow (guest apply with name, email, resume, note; candidate one-step apply); "No account needed"; already-applied and closed messages; employer cannot apply; translated title and description; verified-company mark; tags capitalised; languages on their own line below the tags; salary range with a gap
    ACCEPT      1 header card: logo initials, title, company, verified, location, posted, tags, languages below the tags, salary per month
                2 required skills; for a signed-in candidate each skill is marked "you have it" or "not on your profile" (by shape and text, not colour alone)
                3 side column for a candidate: ring, category, four factor bars with a note each, Apply now with the resume line
                4 side column for a guest: the guest apply form and the "How well do you match?" prompt
                5 three similar jobs
                6 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       `match`, `matched`, `missing` from slice 009; benefits, save and share wait on a person

## Decisions made

- Similar jobs: up to three other published vacancies sharing the most required skills, same seniority first, newest as tie-break. Deterministic, no model.
- The board's Benefits cards have no field in the data model. They are not built (T008).
- Save and share have no defined behaviour (T009).
