<!-- AUTHORING RULES (do not emit into the generated file) -->
- Emit to `specs/<NNN>-<SLUG>/plan.md`. No YAML frontmatter, no HTML comments, no code fences other
  than the two ```text trees. Line 1 is the single H1; line 2 is blank.
- H1 is exactly `# Implementation Plan: <FEATURE_NAME>`. Reuse spec.md's `<FEATURE_NAME>` verbatim,
  parenthetical audience included (e.g. `Vacancy Page (Talent & HR)`) — never invent a variant.
  `<FEATURE_NAME>` is the FULL title WITH the `(<AUDIENCE>)` parenthetical and is what spec.md,
  plan.md and tasks.md put in their H1s; the audience-stripped `<SHORT_NAME>` (`Vacancy Page`) is
  used only by the research.md, data-model.md and quickstart.md H1s — never in this file.
- Line 3 is ONE pipe-delimited header line, three fields, no trailing pipe:
  `**Branch**: \`<NNN>-<SLUG>\` | **Date**: <DATE> | **Spec**: [spec.md](./spec.md)`.
  `<DATE>` is ISO `YYYY-MM-DD`. The branch value is backticked; the pipes carry a single space
  either side.
- `**Input**:` is its OWN paragraph, separated by a blank line — never appended to the header line.
  Form: `**Input**: Feature specification from \`specs/<NNN>-<SLUG>/spec.md\` (clarified <DATE>)`.
  Drop the parenthetical only when spec.md has no Clarifications session.
- ONE markdown link in the whole file — `[spec.md](./spec.md)` on the header line. Every other
  cross-reference (`source-brief.md`, `research.md`, `data-model.md`, `contracts/`, `tasks.md`,
  `specs/<PRIOR>-*/`) is a bare or backticked filename. Never link the constitution.
- This file is a SKELETON, not 002's plan with the names swapped: every domain-specific noun in the
  emit body is a `<TOKEN>`, and an emit-body line that reproduces a real 002 line verbatim while
  carrying no token is a defect UNLESS what it states is a genuine cross-feature constant (the
  PHP/Laravel/TypeScript/React stack line, the PostgreSQL/`pgvector`/SQLite and Linux+queue
  platform lines, WCAG 2.2 AA, the inherited `<PRIOR>` scale figures). 002's feature-specific
  vocabulary (`exchange_rates`, `SalaryFormatter`,
  Match Score bands, currency rounding tables, Socialite) may appear in THESE rules as illustration
  only — never in the emitted body. Where a block repeats an unknown number of times (contract rows
  in the documentation tree, source-tree entries, `**Note on <numeral>**` paragraphs, Complexity
  Tracking rows) the emit body carries an explicit open-ended repeat marker, e.g.
  `<… repeat this row per deliberate complexity; see the rules above …>`; every such marker, and
  every `<… delete … …>` instruction, is itself deleted when emitting.
- Define NO requirement ids here. spec.md is the only definer. This file only cites, as bare
  trailing parentheticals: `(FR-<BLOCK+14>)`, `(SC-<BLOCK+9>)`, `(NFR-<BLOCK+1>, WCAG 2.2 AA)`,
  `(FR-<BLOCK+55>/<BLOCK+56>)` for a pair, `(FR-<BLOCK+11>/<BLOCK+12>/<BLOCK+15>)` for a multi-cite,
  `(FR-<BLOCK+70>–<BLOCK+74>)` for a range, `(FR-<BLOCK+43>/NFR-<BLOCK+3>)` for a cross-family cite,
  `(clarification 2)`. ID block for folder `<NNN>` is `<BLOCK> = (<NNN> - 1) * 100`, i.e. the
  three-digit block START (`003` → 200), and `<BLOCK+n>` is plain numeric addition. EVERY id must
  render to a real three-digit id under literal substitution: with `<BLOCK>` = 100 the forms above
  render `FR-114`, `SC-109`, `NFR-101`, `FR-155/156`, `FR-111/112/115`, `FR-170–174`,
  `FR-143/NFR-103` — the real 002 spellings. Both elements of a pair or range are written IN FULL as
  their own `<BLOCK+n>` (the shared `FR-` prefix is dropped, never the digits): a truncated second
  element — a bare number, or a hardcoded 002 digit, after the slash or the en dash — is a defect.
  Never emit a digit placeholder inside an id either: no `xx` or `x` suffix hung off a block token,
  no bare-letter or angle-bracket digit stand-in. Never hardcode a block from another spec.
- Typography: em dash (—) for prose and heading separators; en dash (–) inside numeric and id
  ranges (`0–100`, `~10–14`, `FR-<BLOCK+70>–<BLOCK+74>`, `US1–US8`); the Unicode arrow → for flow
  and FK targets. Keep ≤ ≥ ≈ · only where they carry meaning. No `->`, no `--`.
  Heading separators are per-artifact, so never copy a sibling's dash: spec.md's story heading takes
  a SPACED ASCII HYPHEN (`### User Story 1 - <Title> (Priority: P1)`) while tasks.md's phase heading
  takes an EM DASH (`## Phase 3: User Story 1 — <short goal> (Priority: P1)`), as do spec.md's
  `### Functional Requirements — <Domain>` and this file's
  `### Source Code (repository root) — additions to the <PRIOR> layout`. Every separator in THIS
  file is an em dash. Emit no ⚠️ and no 🎯: ⚠️ belongs to tasks.md (exactly one, on the Foundational
  phase warning line), and 🎯 `MVP` is a 001-only precedent that canonical 002 does not use — do not
  emit it.
- Hard-wrap prose near 100 columns. Continuation lines under a list item or table-free bullet are
  indented exactly two spaces (three under a numbered item, to clear `1. `). Wrapping is
  per-artifact: this file's prose wraps like spec.md/research.md/quickstart.md prose, but a table
  row and any line inside a ```text fence are ALWAYS one physical line however long — never wrap
  them (tasks.md's task bullets and their `**Goal**` / `**Independent Test**` / `**Checkpoint**`
  lines, and spec.md's `- Q: … → A: …` clarification bullets, are exempt in the same way). Tree
  comments align in a column.
- ## Summary: 1 paragraph (2–3 for a large feature). State what ships, what it reuses from
  `<PRIOR>` (extend, never duplicate), and close with a `Per clarifications:` sentence listing the
  settled answers as semicolon-separated clauses.
- ## Technical Context: exactly NINE bold labels, in this order, each its own paragraph separated by
  a blank line — Language/Version, Primary Dependencies, Storage, Testing, Target Platform, Project
  Type, Performance Goals, Constraints, Scale/Scope. Every value is a sentence ending in a period.
  `**Primary Dependencies** (added on top of <PRIOR>):` may carry that parenthetical. ZERO
  `NEEDS CLARIFICATION` markers survive — resolve each from spec.md, research.md, or `<PRIOR>`'s
  plan before emitting.
- ## Constitution Check opens with the italic gate line verbatim, then the 3-column table with
  header `| Principle | How this plan satisfies it | Status |` and separator row, then EXACTLY these
  seven rows in this order and wording: `I. AI-First Matching`, `II. Performance`,
  `III. Candidate-First & Free`, `IV. Accessibility`, `V. Security/Privacy/Trust`,
  `VI. Radical Simplicity`, `VII. SEO & Discoverability`. Never add, drop, reorder, or rename a row.
  The wording follows canonical 002 throughout, not 001's longer `II. Performance as a Feature` and
  not any longer principle title from the constitution. Row III's "Candidate-First" is a principle
  NAME, not an actor term — see **Canonical terminology** below.
- Status cell is the bare token `PASS`, or `PASS (see note)`. Whenever the feature's stated target
  conflicts with a constitution gate, use `PASS (see note)` and add a `**Note on <numeral>**`
  adjudication paragraph after the table that resolves in the CONSTITUTION's favour — copy 002's
  precedent: the spec said LCP < 2.5s, the constitution mandates < 2.0s for public pages, so public
  pages are held to < 2.0s and the looser figure applies only to authenticated dashboards, closing
  `No constitutional deviation.` One note per conflicted numeral; omit the notes entirely when every
  status is a bare `PASS`.
- Do NOT close the section with a `**Post-design re-check**:` line. It is a 001-only precedent
  (`specs/001-it-hunt-mvp/plan.md`); canonical 002 ends the section at its `**Note on II**`
  paragraph — at the table itself when every status is a bare `PASS` — and goes straight to
  `## Project Structure`. Follow 002 and omit it, so a reviewer diffing against 002 sees no drift.
- ### Documentation (this feature) is a ```text box-drawing tree listing EXACTLY the files
  `/spec-add` actually emits for this folder — this tree is the contract, so a file in it that is
  not written (or written but absent here) is a defect. ONE carve-out: `spec.md` is NEVER a row in
  the tree even though it is emitted. The header line's `[spec.md](./spec.md)` and the `**Input**:`
  paragraph are its only references in this file (conventions §6.1: "`spec.md` is intentionally
  absent from the tree (`plan.md` links it in the header instead)"; neither real plan.md tree
  carries such a row). `├──` for every entry but the last, `└──` for the last, `│   ` for
  continuation under `contracts/`, two spaces before each `#` comment with comments aligned; nested
  contract comments are indented three spaces after the `#` and are a PLAIN description only — no
  `(auth: …)` annotation, which lives on the contract H2 headings inside `contracts/*.md` (two
  spaces before the parenthetical, per templates/contract.md), never in this tree. Include
  `source-brief.md      # Original stakeholder brief (verbatim)` only when a brief was preserved.
  `plan.md` is always `# This file`; `tasks.md` is always the last entry. `/spec-add` emits
  `tasks.md` in the same run, so describe it as the task breakdown rather than as output created
  later by another command.
- ### Source Code (repository root) — additions to the <PRIOR> layout is a second ```text tree of
  ONLY new or changed paths, each carrying a trailing `#` comment naming what is added; prefix
  additions with `+` inside the comment (`# + WishlistController`). Never restate `<PRIOR>`'s
  untouched tree. A one-line prose lead-in before the fence is allowed when migration context is
  needed.
- **Structure Decision**: one paragraph — the monolith/extension choice, the single-source-of-truth
  services, and the queue/scheduler shape, citing ids where a requirement forces the choice.
- **Canonical terminology**: mandatory paragraph. Pin **Talent** as the spec/UI actor term while
  `candidate_profiles` / `candidate_profile_id` remain the persistence names, and state that no
  table rename is implied. Per decision D3 the only actors are **Talent** (job-seeking side),
  **HR** / **HR-Employer** (hiring side) and **System** (the platform). NEVER write "Candidate" as
  an actor anywhere in this file — not in prose, not in a table cell, not in an illustrative
  example — and never imitate 001's pre-decision actor wording, which predates D3. The word
  survives only as a persistence name (`candidate_profiles`, `candidate_profile_id`), as an existing
  code path (`app/Http/Controllers/Candidate/`, `resources/js/pages/candidate/*`), or as the
  constitution's principle title `III. Candidate-First & Free`.
- ## Complexity Tracking is the 3-column table
  `| Decision | Why Needed | Simpler Alternative Rejected Because |` — one row per deliberate
  complexity, "Why Needed" citing ids or clarifications, the rejection stated as a consequence.
  The row count is feature-dependent (002 has four), so the emit body carries a repeat marker
  instead of a fixed number of rows. Close with a single `>` blockquote naming one deliberate
  simplification under Principle VI.
- Never write application code, never flip a checkbox, never reference a task id (`T0xx`) here.
<!-- END RULES -->

<!-- TEMPLATE (emit from here; substitute every <TOKEN>) -->
# Implementation Plan: <FEATURE_NAME>

**Branch**: `<NNN>-<SLUG>` | **Date**: <DATE> | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/<NNN>-<SLUG>/spec.md` (clarified <DATE>)

## Summary

<One paragraph: what <FEATURE_NAME> delivers for <AUDIENCE> on top of the <PRIOR> foundation —
name the surfaces and capabilities in a single enumerated sweep, then say what it reuses from
<PRIOR> (stack, matching layer, data model) and that it extends rather than duplicates them.>
Per clarifications: <settled answer 1>; <settled answer 2>; <settled answer 3>.

## Technical Context

**Language/Version**: PHP 8.4 (Laravel 12), TypeScript 5.7 / React 19 (Inertia 2).

**Primary Dependencies** (added on top of <PRIOR>): <packages, workers, and internal services this
feature adds, each with the role it plays> and the existing `AiMatchingService` with deterministic
fallback.

**Storage**: PostgreSQL 16 + `pgvector` (prod) / SQLite (dev) as in <PRIOR>. New tables:
`<table_a>`, `<table_b>` <… list every new table data-model.md defines …>, plus extensions to
<the existing <PRIOR> tables this feature alters, as backticked names>. <Cache note.>

**Testing**: PHPUnit through `composer test`; TypeScript through `npm run types`; formatting
through `npm run format:check`; read-only ESLint through `npx eslint .`; `npm run build` for
frontend integration; feature-specific browser, accessibility, and performance checks only when
the repository already provides them or the approved spec explicitly adds them.

**Target Platform**: Linux server + queue/scheduler workers; mobile-first responsive web.

**Project Type**: Web application (Laravel monolith + Inertia/React), extending <PRIOR>.

**Performance Goals**: This feature's own targets are <targets>. **Public <surface> pages still meet
the stricter <PRIOR>/constitution budget of LCP < 2.0s** (see Constitution Check). <What never
blocks initial render.>

**Constraints**: WCAG 2.2 AA; GDPR incl. embedding/AI-data deletion; <domain constraint>; AI
suggests/scores but never finalizes decisions.

**Scale/Scope**: Inherits <PRIOR> scale (~10k vacancies, ~50k profiles, ≥5k applicants/vacancy);
~<n>–<m> additional screens/surfaces (<screen list>).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How this plan satisfies it | Status |
|-----------|----------------------------|--------|
| I. AI-First Matching | <How embeddings/scoring are reused and kept explainable; grounded explanations (FR-<BLOCK+2>); deterministic fallback retained.> | PASS |
| II. Performance | <SSR, async AI, caching, virtualization — and which budget public pages are held to.> | PASS (see note) |
| III. Candidate-First & Free | <Guest path, no paywall, mobile-first (clarification 1).> | PASS |
| IV. Accessibility | <Keyboard/labels/contrast across this feature's surfaces; axe gate (NFR-<BLOCK+1>, WCAG 2.2 AA).> | PASS |
| V. Security/Privacy/Trust | <Auth, RBAC, access logging, GDPR, identity privacy.> | PASS |
| VI. Radical Simplicity | <One-click actions, single formatter/service, deferred scope.> | PASS |
| VII. SEO & Discoverability | <Public pages keep <PRIOR>'s JobPosting/Organization schema + SSR.> | PASS |

<… emit ONE **Note on <numeral>** paragraph per status cell marked `PASS (see note)`, resolving the
conflict in the constitution's favour and closing with `No constitutional deviation.`; delete the
paragraph below entirely when every status is a bare `PASS` …>

**Note on <numeral>**: The spec states <looser target> for this feature, but the constitution
mandates <stricter gate> for <the surface the gate covers>. Resolution: **<the surface> is held to
<stricter gate>**; the <looser figure> applies only to <the narrower surface it may cover>. No
constitutional deviation.

## Project Structure

### Documentation (this feature)

<… the `source-brief.md` row below is conditional: delete it when no stakeholder brief was
preserved. `spec.md` is deliberately NOT a row — do not add one …>

```text
specs/<NNN>-<SLUG>/
├── plan.md              # This file
├── source-brief.md      # Original stakeholder brief (verbatim)
├── research.md          # Phase 0: decisions (<decision topics>)
├── data-model.md        # Phase 1: new tables + extensions to <PRIOR> entities
├── quickstart.md        # Phase 1: run & verify this feature locally
├── contracts/           # Phase 1: API contracts
│   ├── <contract-a>.md  #   <what it covers>
│   └── <contract-z>.md  #   <what it covers>
└── tasks.md             # Phase 2: task breakdown — every checkbox unchecked
```

<… repeat the `│   ├── <contract-n>.md` row per contract file emitted, `│   └──` on the last one;
see the tree rules above …>

### Source Code (repository root) — additions to the <PRIOR> layout

```text
app/
├── Models/                    # + <NewModelA>, <NewModelB>
├── Http/Controllers/
│   ├── Candidate/             # + <TalentController>; <existing action> supports guest
│   ├── Employer/              # + <HrControllerA>, <HrControllerB>
│   └── Auth/                  # + <AuthController>
├── Services/
│   ├── <Domain>/              # <ServiceName> (SINGLE source of <rule>)
│   └── Ai/                    # + <AiExtensionA>, <AiExtensionB> (grounded)
├── Jobs/                      # + <QueuedJobA>, <QueuedJobB>
└── Policies/                  # <access + privacy policies>

resources/js/
├── pages/
│   ├── <feature>.tsx          # <Talent surface>
│   └── employer/<feature>/*   # <HR surfaces>
└── components/                # <ComponentA>, <ComponentB>, <ComponentC>

routes/                        # web.php (Inertia) + api.php; <auth.php extension>
config/                        # + config/<feature>.php (<keys>)
tests/                         # PHPUnit Feature/Unit tests; feature-specific acceptance coverage
```

<… repeat, add or delete entries above per new or changed path this feature touches — only new or
changed paths appear, never <PRIOR>'s untouched tree; see the tree rules above …>

**Structure Decision**: Extend the <PRIOR> monolith. <The single-source-of-truth service and the
requirement that forces it (FR-<BLOCK+14>) consumed everywhere.> <Queue/scheduler shape.> <How AI
extensions hang off `AiMatchingService`, keeping the fallback path intact.>

**Canonical terminology**: The spec/UI actor term is **Talent** (never "Candidate") — it is what
this feature's screens, contracts (`auth: talent`), and requirement text use. Persistence names are
unchanged: the table stays `candidate_profiles` and the foreign key stays `candidate_profile_id`,
carried over from <PRIOR>. No table, column, or namespace rename is implied by the terminology —
`app/Http/Controllers/Candidate/` keeps its path; only user-facing and spec language says Talent.

## Complexity Tracking

| Decision | Why Needed | Simpler Alternative Rejected Because |
|----------|------------|--------------------------------------|
| <Deliberate complexity 1> | <Requirement forcing it (FR-<BLOCK+12>/<BLOCK+13>).> | <Consequence of the simpler option: which requirement it fails.> |
| <Deliberate complexity 2> | <Clarification 3 — <settled answer>.> | <Consequence of the simpler option.> |
| <Deliberate complexity 3> | <Requirement forcing it (FR-<BLOCK+70>–<BLOCK+74>).> | <Consequence of the simpler option.> |

<… repeat this row per deliberate complexity; see the rules above …>

> <One deliberate deferral or simplification (clarification <n>), and the scope/risk surface it
> reduces per Principle VI.>
<!-- END TEMPLATE -->
