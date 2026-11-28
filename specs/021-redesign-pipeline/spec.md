# Redesign: AI pipeline

**Slice**: 021-redesign-pipeline | **Tier**: single | **Depends on**: 006, 007, 008, 009
**Source**: board "AI pipeline"

## Page card

    PAGE        AI pipeline (resources/js/pages/hr/pipeline.tsx, Hr/PipelineController.php, ApplicationActionController.php, ApplicationNoteController.php)
    BOARDS      AI pipeline
    STATES      list with a selected applicant; filtered empty ("No applicants match the current filters."); AI scored; keyword scored ("Deterministic match score (AI unavailable)"); guest applicant; no notes
    COMPONENTS  StatTile, MatchRing, MatchBadge, FactorBars, SegmentedControl, Badge
    KEEP        stage actions (Advance, Invite to interview, Request info, Decline) and their endpoints; notes ("Visible to your hiring team only."); the AI category filter and its query params; the funnel and views analytics; guest marking; stage and category labels through `labels.ts`
    ACCEPT      1 header with the vacancy, status chip and "View public page"
                2 analytics: views, applications and a six-column funnel
                3 category filter chips with counts, and Clear
                4 applicant list rows: initials, name, headline, when, stage, ring or kw badge; selecting a row opens the detail panel
                5 detail panel: score, category, reason, four factor bars, resume link, cover note, four action buttons, notes with an add box
                6 a keyword-scored applicant shows the keyword label, not an AI category
                7 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       `reason` per applicant from slice 009

## Decisions made

- Selection is client state; all applicants of the vacancy are already in the page props.
- Sort stays the existing query param; the board's "Sort: Best match" control only labels it.
