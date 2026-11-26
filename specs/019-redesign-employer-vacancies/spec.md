# Redesign: Vacancies (employer)

**Slice**: 019-redesign-employer-vacancies | **Tier**: single | **Depends on**: 006, 007, 008
**Source**: board "Vacancies"

## Page card

    PAGE        Vacancies (resources/js/pages/employer/vacancies/index.tsx, Employer/VacancyController.php)
    BOARDS      Vacancies (verified), Vacancies (unverified, via its `verified` setting)
    STATES      with vacancies; none yet; company not verified (publishing locked); no company yet
    COMPONENTS  StatTile, Badge, Button cta
    KEEP        publish, close, edit, delete routes and policies; "Publishing is locked until your company is verified by an administrator"; "Create your company first" state
    ACCEPT      1 header with "Post a vacancy" cta
                2 four stat tiles: published, applications with new count, excellent matches, views
                3 a table-like list: title with meta, status, applicants with new count, top match, views, actions
                4 Publish is disabled and visibly locked while the company is unverified, with the banner above the tiles
                5 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       nothing

## Decisions made

- "New" means applied in the last 7 days. "Excellent matches" counts applications whose category is
  `excellent` on this company's published vacancies. "Top match" is the best `ai_match_score` per vacancy.
- The list uses grid rows with `role="table"` semantics, scrolling horizontally below the content width.
