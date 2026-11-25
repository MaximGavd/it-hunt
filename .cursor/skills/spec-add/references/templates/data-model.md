<!-- AUTHORING RULES (do not emit into the generated file) -->
- This artifact is `data-model.md` inside `specs/<NNN>-<SLUG>/`. It is **delta-shaped**: it describes
  only what this feature adds to the schema that `<PRIOR>` already established. Never restate an
  existing table in full, never re-list its existing columns, never imply a rename.
- NO YAML frontmatter. Line 1 is the single H1 `# Phase 1 Data Model: <SHORT_NAME>`, then a blank
  line, then the preamble paragraph. Nothing precedes the H1.
- `<SHORT_NAME>` is the bare feature title with the `(<AUDIENCE>)` parenthetical STRIPPED. spec.md,
  plan.md and tasks.md H1s carry the full `<FEATURE_NAME>` ("Vacancy Page (Talent & HR)");
  research.md, data-model.md and quickstart.md H1s carry `<SHORT_NAME>` ("Vacancy Page") — verified
  against `# Phase 1 Data Model: Vacancy Page`.
- The **H2** order is fixed: preamble → `## Extensions to existing (<PRIOR>) tables` →
  `## New tables` → `## Rules & invariants` → at most ONE closing domain block. Do not add H2
  sections. This binds H2s only; the number of `###` table blocks under the first two sections is
  whatever this feature's delta actually needs (see the shape-exemplar rule below).
- Emit the closing domain block whenever this feature introduces a state machine or a banded metric,
  and omit it otherwise. That condition is independent of whether the delta is empty.
- The skeleton below is a SKELETON, not 002's data-model.md with the table names swapped. Every
  column name, enum value set, category list, index expression and explanatory parenthetical in the
  emit body is a `<TOKEN>` — substitute THIS feature's vocabulary and never carry 002's across
  (`salary_amount`, `mandatory` | `preferred` | `optional` | `disqualifying`, `hr` | `ai`,
  `in_app/email/push`, `google` | `linkedin` are illustration only).
- The `###` table blocks are **shape exemplars, not a fixed inventory**. Emit one block per table the
  delta actually touches, in feature order, with only the columns that feature needs, and delete the
  exemplars you do not use. The emit body carries an explicit repeat marker in each section — keep
  emitting blocks of that shape until the delta is covered, then delete the marker.
- **Emit this file even when nothing changes.** `plan.md` lists `data-model.md` in its Phase 1
  artifact tree, so the file must exist for the tree to be honest. In that case follow the
  empty-delta variant's own marker at the bottom of this template: delete the normal body and emit
  the variant instead, so extensions read `None.` and new tables read
  `None — this feature is read-only over the <PRIOR> schema.` Keep `## Rules & invariants` (read-path
  privacy/GDPR invariants still apply).
- Requirement ids are **defined only in `spec.md`**. This file only cites them. Never introduce a new
  FR/NFR/SC id here.
- Cites are bare trailing parentheticals at end of the bullet, before the period when the bullet is a
  sentence. `<BLOCK>` is the id block START for folder `<NNN>`, computed as `(<NNN> - 1) * 100` —
  folder `003` → block `200` → FR-2xx / NFR-2xx / SC-2xx. `<BLOCK+n>` means plain numeric addition,
  so with `<BLOCK>` = 200 the offset `<BLOCK+14>` renders `214`. Every cite must render to a REAL
  three-digit id under literal substitution. Use exactly these forms — single `(FR-<BLOCK+14>)`;
  pair `(FR-<BLOCK+55>/<BLOCK+56>)` (renders `FR-255/256`); multi
  `(FR-<BLOCK+11>/<BLOCK+12>/<BLOCK+15>)`; range `(FR-<BLOCK+70>–<BLOCK+74>)` with an en dash
  (renders `FR-270–274`); cross-family `(FR-<BLOCK+43>/NFR-<BLOCK+3>)`; success criterion
  `(SC-<BLOCK+9>)`; with a note `(NFR-<BLOCK+1>, WCAG 2.2 AA)`; `(clarification <n>)` for a
  clarification. Never truncate the second element of a pair or range to a bare number, never
  hardcode a digit from another feature's block, and never leave a bare letter as a digit
  placeholder. Substitute the concrete ids from `spec.md`; `<BLOCK>` is never left in the output.
- Exactly ONE markdown link exists per spec folder and it lives in `plan.md`. **No links here.**
  Reference sibling artifacts as bare or backticked filenames (`spec.md`, `contracts/`).
- Typography, literally: em dash `—` for prose and heading separators; en dash `–` in numeric and id
  ranges (`0–100`, `90–100`, `FR-201–205`); the Unicode arrow `→` for FK targets, state flow, and
  extended-enum notation. Keep `≤ ≥ ≈ ·` where they carry meaning. No `->`, no `--`.
- Heading separators in this file are always the **em dash**: `### <existing_table_3> (add — …)`,
  and likewise `### Functional Requirements — <Domain>` in spec.md and
  `## Phase 3: User Story 1 — <short goal> (Priority: P1)` in tasks.md. The spaced ASCII hyphen
  separator appears in exactly one place in the whole spec folder — spec.md's story headings,
  `### User Story 1 - <Title> (Priority: P1)` — and never in this file.
- Hard-wrap prose near 100 columns. Continuation lines under a list item are indented exactly two
  spaces so they align under the bullet text. EXEMPT, always one physical line however long: every
  table row, and every line inside a fenced block (the band line in particular).
- Column names are `snake_case` in backticks inside the `###` table field lists. FKs are written
  `` `vacancy_id` → vacancies `` — the target table is bare snake_case plural, never backticked,
  never linked. Carve-out: in `## Rules & invariants` prose and in the COUNT/aggregate bullet under a
  table, column and table names are written **bare** — "COUNT over vacancy_id", "cascades to
  embeddings, wishlist_items, salary_proposals". A log table named as a write target keeps its
  backticks ("MUST write `cv_access_logs`").
- Enums are lowercase snake_case, each value backticked, pipe-separated:
  `` `draft` | `published` | `closed` ``. An enum widened on an existing table is written
  `` `status` enum extended → `draft` | `published` | … `` so the delta is visible.
- Money is an integer minor-units column plus a **separate** uppercase-ISO currency column
  (`` `salary_amount` `` + `` `salary_currency` ``). Never a float, never a combined string. Keep the
  money/precision policy sentence in the preamble whenever this feature touches money.
- Do **not** append a `timestamps, soft delete (GDPR)` bullet to this delta's new tables: they
  inherit the base schema's timestamp/soft-delete policy silently. No new table in the canonical 002
  delta carries that bullet (it exists only on 001's base tables, e.g. `### users`). State a policy
  explicitly for one case only — the append-only audit/log table: say it is append-only and give it
  no soft delete.
- `unique(...)` and `Index:` / `Indexes:` bullets are lowercase and list backticked columns
  comma-separated. The trailing note is OPTIONAL, and its punctuation follows what the constraint
  buys: an em-dash clause for a uniqueness constraint that buys idempotency
  (`` unique(`candidate_profile_id`,`vacancy_id`) — idempotent save ``); a semicolon clause for
  latest-row-wins uniqueness (`` unique(`base_currency`,`quote_currency`,`fetched_at`); latest row
  per pair used at view time ``); a parenthetical for index bullets
  (`` Index: `sent_at IS NULL, scheduled_send_at` (scheduler sweep of due rows) ``); and no note at
  all where the constraint is self-evident (`` unique(`provider`,`provider_id`) ``). Expression
  indexes keep their natural spacing, including the space after a comma.
- In prose, refer to a row by its **lowercase singular table noun** — "a vacancy MUST NOT be
  `published`", "deleting an application". PascalCase is reserved for service/class names
  (`SalaryFormatter`) and for the `## State Transitions (<Entity>)` heading, whose parenthetical
  names the entity as the prior spec's entity list does. Table headings are snake_case plural
  (`### applications`). Under `## Extensions`, headings carry the ` (add)` suffix.
- Terminology: **Talent** is the actor term in all prose. The persistence names stay
  `candidate_profiles` / `candidate_profile_id` — that is deliberate and must not be "fixed". Never
  write Candidate as an actor.
- A per-table invariant that belongs to one table stays a `- Rule:` bullet under that table.
  Cross-table invariants go in `## Rules & invariants` as
  `- **<Label>**: <invariant> (FR-<BLOCK+n>)`. Always include a **Privacy** and a **GDPR** entry.
- The closing block is a domain artifact, not decoration: either `## State Transitions (<Entity>)`
  with a fenced ```text ASCII flow, or `## <Metric> bands (from FR-<BLOCK+n>)` with a fenced ```text
  band line. Follow the fence with exactly one prose paragraph — no blank line between fence and
  paragraph — naming the side effects of a transition, or the boundary values and the SC id whose
  tests fix them.
- Band cut points are THIS feature's, never copied: emit exactly as many `·`-separated segments as
  the metric defines, and the boundary list in the paragraph must enumerate exactly the adjacent
  pairs of the bands in the fence — no more, no fewer. For illustration only, 002's Match Score reads
  `90–100 Excellent · 80–89 Strong · 70–79 Good · 55–69 Potential · 40–54 Weak · 0–39 Does Not Meet`
  followed by `Boundary values (39/40, 54/55, 69/70, 79/80, 89/90) fixed by SC-109 tests.` A
  different banded metric — a confidence threshold, a completeness score, a freshness window — has
  a different scale and different cut points; never emit 002's numbers under another metric's name.
<!-- END RULES -->

<!-- TEMPLATE (emit from here; substitute every <TOKEN>) -->
# Phase 1 Data Model: <SHORT_NAME>

Extends the <PRIOR> data model. New tables + additive columns on existing tables. Field lists indicative;
finalized in migrations. All money stored as integer minor units + currency to avoid float drift.

## Extensions to existing (<PRIOR>) tables

### <existing_table> (add)
- `<column>` enum: `<value_a>` | `<value_b>` | `<value_c>` (default null → platform default)
- `<json_column>` (json), `<json_column_2>` (json) — supplements existing <what>

### <existing_table_2> (add)
- <Group label 1>: `<amount_column>` (nullable, fixed), `<min_column>`, `<max_column>` (nullable,
  range), `<currency_column>`, `<period_column>` enum: `<period_value_a>` | `<period_value_b>` |
  `<period_value_c>` | `<period_value_d>`, `<flag_column>` bool
- <Group label 2>: `status` enum extended → `draft` | `published` | `<new_state_a>` |
  `<new_state_b>` | `<new_state_c>` | `closed`
- `<json_column>` (json, nullable — per-<scope> override of the global default; clarification <n>)
- `<flag_column>` bool default **false** (<AUDIENCE> opt-in; clarification <n>)

### <existing_table_3> (add — <PRIOR> already supports <capability> via nullable <fk_column>)
- `<group_column>` enum: `<value_a>` | `<value_b>` | `<value_c>` | `<value_d>`
- `<json_column>` (json — <what the list holds>)
- `status` enum: `<state_a>` | `<state_b>` | `<state_c>` | `<state_d>` | `<state_e>` |
  `<state_f>` | `<state_g>`
- `<derived_field>` handled via existing `<prior_table>` (<PRIOR>)

## New tables

### <new_table>
- `id`, `<column>`, `<column_2>`, `<decimal_column>` (decimal), `source`, `fetched_at`
- unique(`<column>`,`<column_2>`,`fetched_at`); latest row per <pair> used at <read moment>
- Index: (`<column>`,`<column_2>`,`fetched_at` desc)

### <new_table_2>
- `id`, `<fk_column>` → <referenced_table>
- `category` (<value_a>/<value_b>/<value_c>/<value_d>/<value_e>/<value_f>/
  <value_g>/<value_h>)
- `value` (string/json), `type` enum: `mandatory` | `preferred` | `optional` | `disqualifying`
- `source` enum: `hr` | `ai`, `approved_by` → users (nullable), `approved_at` (nullable)
- Rule: a <Entity> MUST NOT be `published` while any `source=ai` row has `approved_at` null
  (FR-<BLOCK+30>)

### <new_table_3>
- `id`, `candidate_profile_id` → candidate_profiles, `<fk_column>` → <referenced_table>, `created_at`
- unique(`candidate_profile_id`,`<fk_column>`) — idempotent <action> (SC-<BLOCK+5>)
- <AUDIENCE> "<aggregate label>" = COUNT over `<fk_column>`; identities never exposed via this path
  (FR-<BLOCK+31>)

### <new_table_4>
- `id`, `application_id` → applications (nullable if <precondition>), `candidate_profile_id`
  (nullable for guests → use application guest fields), `<fk_column>`
- `amount` (int minor units), `currency`, `period`, `note` (nullable)
- `<derived_column>` enum: `<value_a>` | `<value_b>` | `<value_c>` | `<value_d>`

### <new_table_5>
- `id`, `application_id` → applications, `reason` (enum/string), `message` (final text)
- `scheduled_send_at` (UTC; computed as <schedule rule> in the Talent's tz), `channels` (json:
  in_app/email/push), `sent_at` (nullable)
- Index: `sent_at IS NULL, scheduled_send_at` (scheduler sweep of due rows)

### <new_table_6>
- `id`, `user_id` → users, `provider` enum: `<value_a>` | `<value_b>`, `provider_id`
- `linked_at`, `unlinked_at` (nullable); NO password/token secrets beyond what <protocol> requires
- unique(`provider`,`provider_id`)
- timestamps, soft delete (GDPR)

### <new_log_table>
- `id`, `<actor_fk_column>` → users, `<subject_fk_column>` → <referenced_table>, `<verb>_at`,
  `ip_address`
- Append-only audit of <what is audited> (FR-<BLOCK+62>)

## Rules & invariants

- **<Immutability label>**: original `<column_prefix>_*` fields never mutated by <derivation>;
  <derived values> are computed at read time and the <inputs> are captured (FR-<BLOCK+11>/<BLOCK+12>).
- **<Rounding label>**: only `<ServiceClass>` applies the <rule>; range min ≤ max after rounding
  (FR-<BLOCK+13>).
- **<Gate label>**: <precondition> blocks <action> (FR-<BLOCK+41>).
- **<Opt-in label>**: only when `<table>.<flag_column> = true`; otherwise <fallback outcome> and the
  row stays reviewable (FR-<BLOCK+52>).
- **Privacy**: <aggregate> and analytics queries MUST NOT join to identities without a permitted
  action; <sensitive opens> MUST write `<new_log_table>`.
- **GDPR**: deleting a Talent cascades to embeddings, `<new_table_3>`, `<new_table_4>`, and
  AI-derived fields (FR-<BLOCK+14>).

## State Transitions (<Entity>)

```text
<state_a> → <state_b> → <state_c> → <state_d> → <state_e>
   └──────────────┴───────────┴────────→ <terminal_state> (one-click, any stage)
```
Each transition writes a `<event_table>` row, may send a notification using a `<template_table>`
row, and is recorded in `audit_logs`.

<!-- OR — emit exactly ONE closing block; delete this marker line and the unused form -->

## <Metric> bands (from FR-<BLOCK+40>)

```text
90–100 <Band A> · 80–89 <Band B> · 70–79 <Band C> · 55–69 <Band D> · 40–54 <Band E> · 0–39 <Band F>
```
Boundary values (each band edge pair, e.g. `<lo-1>/<lo>`) fixed by SC-<BLOCK+9> tests.

<!-- EMPTY-DELTA VARIANT — when this feature changes no schema, the whole body below replaces
     everything after the H1; keep the file so plan.md's artifact tree stays honest -->

Extends the <PRIOR> data model. This feature adds no tables and no columns. Field lists in <PRIOR>
remain authoritative; any future change ships as its own migration.

## Extensions to existing (<PRIOR>) tables

None.

## New tables

None — this feature is read-only over the <PRIOR> schema.

## Rules & invariants

- **Read-only**: every surface in this feature reads existing rows; no write path is introduced
  (FR-<BLOCK+63>).
- **Privacy**: <aggregate> and analytics queries MUST NOT join to identities without a permitted
  action.
- **GDPR**: no new personal data is stored, so <PRIOR>'s deletion cascade is unchanged (FR-<BLOCK+64>).

<!-- END TEMPLATE -->
