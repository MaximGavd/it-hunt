# Redesign: a candidate can prefer several work types

**Slice**: 025-multi-work-type | **Tier**: full | **Depends on**: 016, 011
**Board**: `docs/design-reference/boards/Profile.dc.html` (Work type), `Jobs.dc.html` ("Matching on": "Work type  Remote, Hybrid")
**Date**: 2026-11-27

## Goal

The Profile board lets a candidate pick any of Remote, Hybrid and Office (several can be on at once).
The code stores and edits one value. The owner reported this as a visible difference from the design.
This slice makes the candidate preference a set, and leaves a vacancy with exactly one work type.

## Requirements

- **FR-901** `candidate_profiles` gains `work_types` (JSON array, nullable). A migration backfills it from
  the existing `work_type` (`remote` becomes `["remote"]`, empty stays null). The old `work_type` column is
  kept, no longer read or written, so the migration is reversible; dropping it is a later slice.
- **FR-902** `PUT /profile` accepts `work_types`: an array of at most 3 distinct values from `remote`,
  `hybrid`, `office`. An empty array or a missing key means no preference. Any other value fails validation
  on `work_types.N`. The stored order is always remote, hybrid, office.
- **FR-903** The profile page prop carries `profile.work_types` (array, never null). No `work_type` key.
- **FR-904** Profile strength counts the work-type field as filled when at least one value is set.
- **FR-905** The Jobs page "Matching on" data carries `work_types` (array) instead of `work_type`, and the
  aside shows them joined by a comma and a space (for example "Remote, Hybrid"), in the order above.
- **FR-906** Search results are not filtered by the candidate's work types. A vacancy still has one
  `work_type`, and the vacancy editor keeps its single-choice control.
- **FR-907** The Profile page control is a multi-toggle: three buttons, each `aria-pressed`, any
  combination (including all three or none) can be on. Pressed look: red 8% fill, red 1 px border, a
  check mark; unpressed: transparent, 1 px `#2C2C36` border, muted text. 40 px high, 9 px radius, 8 px gap.

## Success criteria

- **SC-901** Saving `["remote","hybrid"]` stores and returns exactly that; saving all three works; saving
  `[]` stores no preference (FR-902).
- **SC-902** `["moon"]`, a duplicate, or four values are rejected with an error on `work_types` or
  `work_types.N` (FR-902).
- **SC-903** After the migration a profile that had `work_type = hybrid` returns `work_types = ["hybrid"]`
  and one with no value returns `[]` (FR-901, FR-903).
- **SC-904** The profile strength counts a profile with only `work_types` set, and does not count an empty one (FR-904).
- **SC-905** The Jobs page carries `work_types` in "Matching on" and no `work_type` key (FR-905).
- **SC-906** In the browser the three buttons toggle independently and all three can be pressed at once (FR-907).
