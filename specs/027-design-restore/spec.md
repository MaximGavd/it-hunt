# Redesign: restore visible design details the first pass left out

**Slice**: 027-design-restore | **Tier**: single | **Depends on**: 010, 015, 024
**Source**: the owner's review on 2026-11-27 ("pay a big attention on design"), `hunt/redesign/conflicts.md`

The first pass followed the data over the boards in places. The owner ruled that the board wins unless
restoring it needs a new product concept. This slice restores the items that only need data the app
already has. It does not add endpoints or migrations.

## Rules

- The board file in `docs/design-reference/boards/` is the contract; copy sizes, colours and wording from it.
- No migration, no new route. Reading existing columns in an existing controller is allowed.
- Keep what stays dropped (see `hunt/decisions.md`, Approved decisions, and the owner's overrule on 2026-11-27).
- After each change, view the page in the browser against the board and write down what still differs.
