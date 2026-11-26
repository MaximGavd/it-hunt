# Redesign: match explanations (backend)

**Slice**: 009-redesign-match-backend | **Tier**: full | **Depends on**: none (pages 011, 012, 015, 021 depend on it)
**Branch**: `009-redesign-match-backend` | **Date**: 2026-11-26

## Goal

The redesign shows a reason and a have-or-lack skill list next to every match score. This slice
produces them from data that already exists. No model is called; the AI matcher stays a later slice.

## Requirements

- **FR-801** `MatchResult` gains `reason` (one sentence), `matched` and `missing` (lists of skills,
  stack items and languages the vacancy asks for, split by what the profile has).
- **FR-802** A `MatchExplainer` builds the reason from the four factors and the matched and missing
  lists: it names up to two strongest matches and the weakest gap. Output is deterministic and is the
  same for any matcher that fills the four factors.
- **FR-803** Search results for a signed-in candidate who has a profile carry `match` with `score`
  (0 to 100), `category`, `factors`, `reason`, `matched`, `missing`, `is_ai`. Guests, employers and
  candidates without a profile get `match: null`.
- **FR-804** The vacancy page carries the same `match` for that candidate, and `null` otherwise.
- **FR-805** A `TopMatches` service returns up to 3 published vacancies for a profile, ranked by score
  then newest, scoring at most 500 candidate vacancies.
- **FR-806** Each pipeline applicant carries `reason`, built from the stored `ai_factors`; stored
  scores are never recomputed. A keyword-scored applicant gets a reason that says so.
- **FR-807** A scoring error never breaks a page: the match is `null`, the error is logged, browsing
  and applying continue (constitution I).

## Non-functional

- **NFR-801** A search page scores at most 20 vacancies, with no N+1 queries, in-process, no network.
- **NFR-802** No personal data leaves the application; this slice makes no outbound call.

## Success criteria

- **SC-801** For a profile with React and TypeScript against a vacancy requiring React, TypeScript and
  GraphQL, `matched` is `[React, TypeScript]`, `missing` is `[GraphQL]` and the reason names GraphQL (FR-801, FR-802).
- **SC-802** The same inputs always produce the same reason string (FR-802).
- **SC-803** `/jobs` as a signed-in candidate returns `match` on every result; as a guest returns `null` on every result (FR-803).
- **SC-804** `/jobs/{slug}` returns `match` for the candidate and `null` for a guest (FR-804).
- **SC-805** `TopMatches` returns at most 3, sorted by score, and never scores more than 500 vacancies (FR-805).
- **SC-806** The pipeline payload carries a `reason` for every applicant and runs no matcher (FR-806).
- **SC-807** A matcher that throws yields `match: null` and a normal 200 page (FR-807).

## Decisions made

- Scores for search results are computed on the request, with the bound `AiMatchingService`, because a
  page is at most 20 results. No cache, no migration. If this proves slow, caching is a later slice.
- The reason sentence is English source text passed through `t()` on the frontend; the backend returns
  structured parts (`strong`, `gap`) next to the sentence so the page can translate them.
