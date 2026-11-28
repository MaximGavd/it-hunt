# Redesign decision log

Choices the plan made itself, as the autonomous-redesign flow allows for reversible visual and
behaviour-neutral decisions. Each has its evidence and where it lives, so changing it later is one edit.
Written by `hunt-add` on 2026-11-26 from the redesign canvas boards.

| # | Decision | Evidence | Lives in |
|---|---|---|---|
| L1 | Fonts: Space Grotesk, Inter, JetBrains Mono, Instrument Serif; self-hosted; fallback stacks until the files exist | Foundations board; privacy and speed | `resources/css/app.css` (006 T002, T007) |
| L2 | Q3 theme map is moot: dark only, no light theme | design-rules-decisions.md (2026-07-14) | nowhere |
| L3 | Q4 glass: blur 18 px, fill `rgba(26,26,34,0.72)`, border 9%, solid fallback | Home and Jobs boards | `.glass` utility (006 T003) |
| L4 | Q5 spacing: salary gap 8 px around a spaced dash, input padding 16 px, tag gap 6 px, body padding 50 px desktop and 32 px below `sm` | boards | tokens and components |
| L5 | 56 px button label is 19 px / 600 so white on `#FB3D46` passes as large text | WCAG large-text rule | `button.tsx` (006 T006) |
| L6 | Match scale colours and thresholds (0.85, 0.70, 0.55) | Foundations and Pipeline boards | `lib/labels.ts` (007 T001) |
| L7 | Search results are scored on the request, at most 20 per page, no cache, no migration | spec 009 | `SearchController` (009 T005) |
| L8 | The match reason is built deterministically from factors and have-or-lack lists, no model | spec 009 | `MatchExplainer` (009 T003) |
| L9 | Guests see the newest three published vacancies on Home, without a ring | Home board has no profile to score for a guest | `HomePageController` (010 T003) |
| L10 | Similar jobs: most shared required skills, same seniority first, newest as tie-break | Vacancy board | `VacancyController` (012 T006) |
| L11 | "New" means applied in the last 7 days; "excellent matches" counts category `excellent` on published vacancies | Vacancies board | `VacancyController` (019 T001) |
| L12 | `sort` param accepts relevance, newest, salary; anything else is relevance | Jobs board | `SemanticSearch` (011 T001) |
| L13 | Employers and HR keep the hub of links on the dashboard; only candidates get the new view | Dashboard board is candidate-only | `DashboardController` (015 T001) |
| L14 | Matching check in the vacancy editor is three client-side rules, advice only | Post a vacancy board | form.tsx (020 T005) |
| L15 | Pure match helpers live in `lib/labels.ts` and are tested in `labels.test.ts` because `vitest.config.ts` is protected | 007 | `labels.ts` |
