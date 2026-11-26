# Redesign: fidelity pass

**Slice**: 024-redesign-fidelity | **Tier**: single | **Depends on**: 006 to 023
**Source**: `docs/design-reference/boards/*.dc.html`

The page slices were built from the page cards and the design rules, not from the boards themselves, and
the 30 KB translation budget forced shorter copy. The owner reported that the home page and the footer
differ from the boards. This slice compares each page with its board source file and fixes every
difference in copy, structure, spacing, colour, radius and font role.

## Rules

- The board file is the contract. Read it as text. Copy strings verbatim (through `t()`), keep the
  section order, eyebrows, spacing and sizes.
- Keep behaviour and routes unchanged. Keep what the owner dropped by decision (see
  `hunt/decisions.md`, Approved decisions) dropped.
- Where a board needs data the app does not have, keep the static sample but label it, and record the
  gap in `hunt/redesign/conflicts.md`.
- Do not widen the scope: no new endpoints, no migrations.
- Never write a native number input (`type="number"`): use the shared `NumberInput`. Never use CSS `capitalize`, native `select`, or hover motion. The design lint rejects them and a phase that adds one goes RED.
- Checks stay green; the translation budget is 40 KB.
- No visual compare exists. After the change, write in the phase report which board elements you
  matched and which you could not.
