# Redesign: Job search

**Slice**: 011-redesign-jobs | **Tier**: single | **Depends on**: 006, 007, 008, 009
**Source**: board "Job search"

## Page card

    PAGE        Job search (resources/js/pages/search.tsx, layouts/app/search-layouts/search-found.tsx, app-search-content.tsx, Candidate/SearchController.php, Services/Search/SemanticSearch.php)
    BOARDS      Job search (filter dropdown open)
    STATES      results; empty ("No jobs matched your search."); keyword results (meta.ai false); signed-in with profile; guest
    COMPONENTS  MatchRing, MatchBadge, SegmentedControl, existing SimpleSelect and NumberInput, Pagination, VacancySalary
    KEEP        query params q, seniority, work_type, employment_type, salary_min, page; pagination; display currency; translated titles; "Job titles translated automatically"; keyword-match label when meta.ai is false; filter panels use the project's custom dropdown, never native
    ACCEPT      1 glass search bar with the "/" key hint focusing it
                2 filter row: seniority, work type, employment, salary from, Reset; the open panel uses the custom dropdown
                3 sort control: Best match, Newest, Salary, working through a `sort` param
                4 result cards as on the board: logo initials, title, company, verified mark, location, posted, tags (first letter capital), salary with a spaced range, reason line, ring and badge
                5 the "Matching on" aside shows only for a signed-in candidate with a profile
                6 when meta.ai is false the page says results are keyword matches
                7 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       `match` per result from slice 009

## Decisions made

- `sort` accepts `relevance` (default), `newest`, `salary`; anything else falls back to relevance.
- The "/" shortcut is a plain keydown on the search input's page region, not a global handler.
