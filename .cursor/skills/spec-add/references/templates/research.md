<!-- AUTHORING RULES (do not emit into the generated file) -->
- Emit to `specs/<NNN>-<SLUG>/research.md`. This is the Phase 0 artifact: it records *decisions*, not
  design and not tasks. No schema DDL (that is data-model.md), no endpoint tables (that is contracts/),
  no task-style step lists — numbered implementation steps with owners, files or checkpoints belong
  to tasks.md. A short numbered *rule algorithm* inside a `**Decision**` is allowed and expected
  (see the block-order rule below).
- The skeleton below is a SKELETON, not 002's research.md with the names swapped. Section count and
  section topics are derived from THIS feature's contested choices. 002's subject matter (salary
  rounding, exchange-rate timing, "For You" recommendations, Match Score weighting, AI filters,
  delayed decline notifications, OAuth providers, wishlist/CV privacy) is illustration only — never
  emit a section because 002 has one, and never carry 002's decision prose across.
- NO YAML frontmatter. Line 1 is the single H1 `# Phase 0 Research: <SHORT_NAME>`, then one blank
  line, then the purpose paragraph. Exactly one H1 in the file.
- `<SHORT_NAME>` is the bare feature title with the `(<AUDIENCE>)` parenthetical STRIPPED. spec.md
  and plan.md H1s carry the full `<FEATURE_NAME>` ("Vacancy Page (Talent & HR)"); research.md,
  data-model.md and quickstart.md H1s carry `<SHORT_NAME>` ("Vacancy Page") — verified against
  `# Phase 0 Research: Vacancy Page` and `# Phase 1 Data Model: Vacancy Page`.
  `<SHORT_NAME_LOWER>` is `<SHORT_NAME>` lowercased for use inside prose ("the vacancy page").
  `<k>` stands for a clarification ordinal — substitute the real digit.
- Purpose paragraph: one or two lines, ≤ 100 columns, naming (a) the audience-facing subject of the
  spec, written as `the <SHORT_NAME_LOWER>`, (b) the prior spec it builds on (`<PRIOR>`), and (c) the
  clarification session date `<DATE>` from spec.md's `### Session <DATE>` heading. Never invent a
  date — copy spec.md's.
- Body sections are numbered H2s: `## <n>. <Topic>` starting at 1, contiguous, no gaps. Aim for 5–8
  sections; one section per genuinely contested choice. Do not manufacture a section for an
  uncontested default.
- The base heading shape is the bare `## <n>. <Topic>`. The `— <qualifying clause>` suffix is
  OPTIONAL and used only where the topic alone is ambiguous: 002 uses it on one heading of eight
  (`## 1. Salary rounding — single source of truth`), while `## 2. Exchange-rate source & timing`
  carries no separator.
- EACH numbered section carries EXACTLY ONE `**Decision**:` line and EXACTLY ONE `**Rejected**:` line
  — no section may have two of either, and no aggregate "Rejected alternatives" block may serve
  several sections. If a topic has no credible rejected alternative it is not a research section;
  fold it into a neighbouring section or drop it.
- Optional third line, only where a choice is deliberately deferred behind an interface or a config
  key: `**Open (plan/impl)**:` (or `**Open (impl)**:` when it is purely an implementation detail).
  Say what is deferred AND what it is deferred behind (e.g. "swappable behind a `RateProvider`
  interface"). Never use it to park an undecided requirement — requirements are decided in spec.md.
- Order within a section is fixed: `**Decision**` → optional numbered rule steps → optional
  sub-bullets → optional table → optional `**Open (…)**` → `**Rejected**`. One blank line between
  blocks. The numbered rule steps are the algorithm the decision locks, introduced by a trailing
  `Rule:` on the `**Decision**` line and written `1. <condition> → <outcome>.` — an ordered rule, not
  an implementation plan. Illustration only (002, not to be copied): a Decision line ending
  "in ONE `SalaryFormatter::round()` (FR-114). Rule:" followed by three numbered steps.
- Every `**Decision**` cites at least one requirement id it satisfies, as a bare trailing
  parenthetical. Every cite must render to a REAL three-digit id under literal substitution:
  `<BLOCK+n>` means plain numeric addition, so with `<BLOCK>` = 200, `<BLOCK+14>` renders `214`.
  Use exactly these forms — single `(FR-<BLOCK+14>)`; pair `(FR-<BLOCK+55>/<BLOCK+56>)` (renders
  `FR-255/256`); range `(FR-<BLOCK+70>–<BLOCK+74>)` with an en dash (renders `FR-270–274`); multi
  `(FR-<BLOCK+11>/<BLOCK+12>/<BLOCK+15>)`; cross-family `(FR-<BLOCK+43>/NFR-<BLOCK+3>)` or
  `(FR-<BLOCK+2>, SC-<BLOCK+1>)`; accessibility `(NFR-<BLOCK+1>, WCAG 2.2 AA)`; success criterion
  `(SC-<BLOCK+9>)`. Never truncate the second element of a pair or range to a bare number, never
  hardcode a digit from another feature's block, and never leave a bare `x` digit placeholder.
- Where a Clarifications answer drove the decision, cite the ordinal in lowercase:
  `(clarification 2)` alone, or combined `(clarification 4 + FR-<BLOCK+51>, SC-<BLOCK+8>)`.
- Requirement ids are DEFINED ONLY in spec.md. research.md cites existing ids and never introduces a
  new one, never renumbers, and never cites an id spec.md does not contain.
- ID block: for folder `<NNN>`, ids live in the block `<BLOCK> = (<NNN> - 1) * 100` — folder 003 →
  `FR-200`+ / `NFR-200`+ / `SC-200`+, folder 004 → `FR-300`+. Ids are always three digits.
  `<BLOCK>` is never left in the output, and never carried in as a literal from another spec — derive
  it. Do NOT cite into the `<BLOCK-100>` (prior feature) space unless the requirement really is
  inherited from `<PRIOR>`, in which case write its real digits and say so in prose.
- Optional sub-bullets, for a decision with named parts: `- **<Sub-topic>**: …`. Bold label, colon,
  then prose. Continuation lines indent two spaces under the bullet text. Use them sparingly — a
  section that needs six sub-bullets is probably two sections.
- Optional small aligned table, only to lock a rule against worked examples. Align the pipes; use
  right-align (`---:`) for numeric columns and centre (`:---:`) for verdict columns; use `✅` for a
  match and `—` for a not-applicable cell. Never wrap a table row, however long. Immediately after
  the table, one or two lines of prose explaining why the rule holds, ending with the literal
  sentence `Locked as a unit-test fixture (spec SC-<BLOCK+2>).` — with the arithmetic resolved to the
  real success-criterion id (002's rounding table closes on `SC-102`; the columns and worked values
  in that table are 002 illustration, not a shape to copy verbatim).
- Trailing section is UNNUMBERED and last:
  `## Remaining implementation-level questions (carried to plan/impl)`, followed by 2–4 terse bullets
  that MIRROR spec.md's `## Open Questions` remaining list, whose lead line this skill emits as
  `**Remaining — to resolve during planning (implementation-level):**`. That wording is a deliberate,
  documented divergence: 002 literally reads "to resolve during /spec-implement", but the speckit
  skills and `.specify/` are deleted from this repo, so citing that command would be a stale
  reference — do not "restore" it. Do not add a question that spec.md does not carry, and do not
  answer one here. Never number this section (001 numbered its open questions as `## 6.` — 002 does
  not; follow 002).
- Typography, exactly: em dash (—) for prose and heading separators; en dash (–) for numeric and id
  ranges (`0–100`, `FR-<BLOCK+70>–<BLOCK+74>`); Unicode arrow (→) for flow, rule steps and FK
  targets, never `->`; keep ≤ ≥ ≈ · only where they carry meaning. Emphasis with `*asterisks*` for a
  stressed word inside prose. Do NOT emit `⚠️` or `🎯` here — 002's research.md contains neither;
  `⚠️` belongs to tasks.md (exactly one, on the Foundational phase warning line) and `🎯 MVP` is a
  001-only precedent that 002 does not use, so do not emit it anywhere.
  Heading separators differ per artifact and are not interchangeable: spec.md's story heading takes a
  spaced ASCII hyphen (`### User Story 1 - <Title> (Priority: P1)`), while tasks.md's phase heading
  and the `### Functional Requirements — <Domain>` heading take an em dash. research.md's optional
  `## <n>. <Topic> — <qualifying clause>` suffix is an em dash.
- Hard-wrap prose near 100 columns. Wrapped list items and wrapped bold-lead lines get a two-space
  continuation indent (three spaces under a numbered rule step, to clear `1. `). Exempt — always one
  physical line however long: every table row and every line inside a fenced block. No trailing
  whitespace. File ends with a single newline.
- ZERO markdown links in this file. The one link in the whole spec folder is plan.md's
  `[spec.md](./spec.md)`. Cross-references here are bare or backticked filenames (`data-model.md`,
  contracts/, 001, 002).
- Backtick every code identifier: classes and methods (`SalaryFormatter::round()`), services
  (`FilterSuggester`), config paths (`config/currency.php`), tables (`exchange_rates`), columns
  (`fetched_at`), config flags (`auto_reject_enabled`).
- Canonical terminology: **Talent** is the actor term in all prose — never "Candidate" as an actor,
  not in a decision, not in a rejected alternative, not in an illustrative example. **HR** (or
  **HR/Employer**) is the hiring-side actor; **System** is the platform. Persistence names stay as
  they are (`candidate_profiles`, `candidate_profile_id`), appear only in backticks and only where a
  table or column is genuinely named; never imply or propose a table rename. Where 001 text says
  "Candidate" as an actor, that is pre-decision wording (decision D3 settled on Talent) — rewrite it
  to Talent rather than imitating it.
- Principle citations are written `constitution Principle I` (roman numeral), inside a Rejected or
  Decision clause, never as a link.
- Marker structure: these rules and the `<!-- … -->` markers themselves are NEVER emitted. Emission
  starts after `<!-- TEMPLATE … -->` and stops at `<!-- END TEMPLATE -->`. Every `<… >` guidance
  line inside the emit region is an instruction to the author and must be deleted from the generated
  file once it has been acted on.
<!-- END RULES -->

<!-- TEMPLATE (emit from here; substitute every <TOKEN>) -->
# Phase 0 Research: <SHORT_NAME>

Decisions and rationale for the <SHORT_NAME_LOWER>, building on <PRIOR> and the <DATE>
clarifications.

<… the three sections below are SHAPE exemplars, not a topic list: one with an ordered rule plus a
worked-example table, one with a deferred `**Open (plan/impl)**` line, one plain. Replace their
topics with THIS feature's genuinely contested choices, keep the numbering contiguous from 1, and
delete this line …>

## 1. <Topic> — <qualifying clause>

**Decision**: <the single chosen approach, in one or two sentences, naming the concrete unit that
owns it> (FR-<BLOCK+14>). Rule:
1. <first condition> → <outcome>.
2. <else condition> → <outcome>.
3. <edge case> → <outcome>.

Verified against all <count> spec examples:

| <Input> | <Test> | <Intermediate> | <Output> | Matches spec |
|--------:|:------:|:--------------:|---------:|:------------:|
| <value> | <yes/no> | <value> | <value> | ✅ |
| <value> | <yes/no> | — | <value> | ✅ |
<… one row per worked example in spec.md; keep every row on one physical line; drop the whole table
and its lead-in when this decision locks no worked examples …>

<one or two lines of prose explaining why the rule is self-consistent and which step rarely fires.>
Locked as a unit-test fixture (spec SC-<BLOCK+2>).

**Rejected**: <alternative one> (<why it fails — drift, untestable, unscalable>); <alternative two>
(<why it fails — contradicts the spec examples>).

## 2. <Topic>

**Decision**: <chosen approach>, owned by `<Service>` and configured in `config/<file>.php`,
persisted in `<table>` with `<column>` + <what else is recorded>. <Behaviour at read time>
(clarification <k>) and <what is recorded about that read>. <What stays immutable>
(FR-<BLOCK+12>/<BLOCK+16>).

**Open (plan/impl)**: <the deliberately deferred choice — e.g. exact provider and cadence>.
Deferred — swappable behind a `<Interface>` interface.

**Rejected**: <alternative one> (<why — the clarification chose otherwise>); <alternative two>
(fails audit FR-<BLOCK+17>).

## 3. <Topic>

**Decision**: Reuse <PRIOR>'s <existing layer>. A `<Service>` <does what>; <the user-visible
surface> appears only <under what condition> (FR-<BLOCK+1>). <The derived output> is built by
`<Builder>` from the *<explicit source of truth>* — <what the component may and may not do>
(FR-<BLOCK+43>/NFR-<BLOCK+3>).

**Rejected**: <alternative> (<risk it introduces> — violates FR-<BLOCK+2>).

<… repeat the numbered-section block per contested choice, 5–8 sections in total, numbered
contiguously with no gaps. Each section keeps EXACTLY ONE `**Decision**` and EXACTLY ONE
`**Rejected**`; the ordered rule steps, sub-bullets, table and `**Open (…)**` line are optional and
must be deleted where the section does not need them. Every `**Decision**` carries at least one id
cite in the `<BLOCK+n>` arithmetic form. Delete this line …>

## Remaining implementation-level questions (carried to plan/impl)
- <integration or provider choice still open>; <library confirmation> + <settings still unverified>.
- <UX or privacy default still open>; <second default>; <third>.
- <correctness intent to confirm with the business> (verified consistent; confirm business intent).
<… 2–4 bullets, each mirroring one entry of spec.md's `## Open Questions` remaining list — never a
question spec.md does not carry, never an answer. Delete this line …>
<!-- END TEMPLATE -->
