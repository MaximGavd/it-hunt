<!-- AUTHORING RULES (do not emit into the generated file) -->
- NO YAML frontmatter. Line 1 is the single H1 `# Tasks: <FEATURE_NAME>`, then one blank line.
  `<FEATURE_NAME>` is the exact string spec.md's H1 carries after its prefix, including any
  `(<AUDIENCE>)` parenthetical — 002 is `Vacancy Page (Talent & HR)` in spec.md, plan.md and tasks.md
  alike. Never invent a different title here.
- EVERY CHECKBOX IS `- [ ]`. This skill plans; it never implements, so it never ticks a box. `- [X]`
  appears in the real 001/002 files only because implementation happened afterwards — do not copy that.
  No `*(partial: …)*` / `*(deferred: …)*` annotations either; those are implementation residue.
- Header block, immediately after the H1: four `**Bold**:` lines, no bullets, no blank lines between
  them —
  `**Input**: Design documents from `specs/<NNN>-<SLUG>/``
  `**Prerequisites**: plan.md, spec.md (+ Clarifications <DATE>), research.md, data-model.md, contracts/`
  `**Tests**: Included — constitution Quality Gates make perf/a11y/security/AI/tests mandatory.`
  `**Depends on <PRIOR>**: …` — CONDITIONAL: emit only when this feature builds on an earlier spec
  (it almost always does). Its value names what is reused, and a wrapped second line states that where
  <PRIOR> tasks already deliver a prerequisite it is noted rather than duplicated. Omit the whole line
  for a genuinely standalone first spec (001 has no such line).
- Prerequisites lists only files that actually exist in this folder. Drop `contracts/` or the
  `(+ Clarifications <DATE>)` parenthetical if there are none.
- Then the legend section, with **no** `---` before it — the rule comes AFTER its three bullets
  (verified: 002 goes header block → blank → `## Format:` → 3 bullets → `---` → Phase 1). Heading
  verbatim: ``## Format: `[ID] [P?] [Story] Description` ``
  Exactly three bullets, in this order:
  `- **[P]**: parallelizable (different files, no dependency)`
  `- **[Story]**: US1–US<STORY_COUNT> per spec; FND = foundational; POL = polish/cross-cutting`
  `- Paths: `app/`, `database/migrations/`, `resources/js/`, `routes/`, `config/`, `tests/``
  Use an EN dash in `US1–US<STORY_COUNT>`, and resolve `<STORY_COUNT>` to the real user-story count in
  spec.md.
- DO NOT emit a `## Path Conventions` section. 001 had one; 002 deliberately folded it into the single
  `Paths:` bullet. 002 wins.
- Phase sequence: `## Phase 1: Setup`; `## Phase 2: Foundational (Blocking Prerequisites)`; then ONE
  phase per user story; then `## Phase <last>: Polish & Cross-Cutting`. Headings are verbatim — not
  001's `Setup (Shared Infrastructure)`, not 001's `Polish & Cross-Cutting Concerns`.
- Put a `---` rule between every pair of phases (and after the legend). No rule before
  `## Dependencies & Execution Order`'s pair of tail sections — see the skeleton.
- Phase 2 opens with the line `**⚠️ No user story work begins until this phase is complete.**` (blank
  line before and after) and closes with `**Checkpoint**: Foundation ready — user stories can proceed.`
- STORY PHASES ARE ORDERED BY PRIORITY, NOT BY STORY NUMBER. Walk P1 stories first, then P2, then P3,
  keeping spec.md's own order inside each priority band. Story numbers therefore run out of order
  (002 goes US1, US2, US3, US4, US5, US8, US6, US7) — that is correct, not a mistake.
- Story phase heading: `## Phase <p>: User Story <s> — <short goal> (Priority: P<k>)`. The separator is
  an EM DASH here, unlike spec.md's user-story headings which use an ASCII hyphen. `<short goal>` is a
  noun phrase of ≈4–9 words, not a sentence, and may quote a UI string ("For You").
- Do NOT append ` 🎯 MVP` to any phase heading. 001 marked its first P1 phase that way; canonical
  002 contains zero `🎯`, and 002 wins. (This is the same 001-vs-002 call made everywhere else in
  this template — do not silently resolve it in 001's favour here.)
- Each story phase opens with exactly two bold lines and closes with one:
  `**Goal**: <one sentence, present tense, what the actor can now do>`
  `**Independent Test**: <seeded precondition> → <observable pass condition>`
  `**Checkpoint**: <one clause naming the capability now demoable>`
  Goal and Independent Test sit on consecutive lines with no blank line between them.
- TEST TASKS COME FIRST inside every story phase, then services/jobs, then endpoints/controllers, then
  UI. Do NOT emit `### Tests` / `### Implementation` subsections — 001 had them, 002 dropped them, and
  002 wins. No H3 of any kind inside a phase.
- Phase <last> (Polish & Cross-Cutting) has no Goal/Independent Test/Checkpoint. Its tasks are the
  cross-cutting gates (analytics, a11y, performance, GDPR, audit logging, AI degradation, design-system
  conformance) and its LAST task is exactly
  `- [ ] T<nnn> [POL] Run quickstart.md verification (steps 1–<n>) end-to-end.`
  `<n>` is the number of the last numbered Verify step in quickstart.md, with an EN dash. If quickstart
  gains or loses a step, fix this number in the same pass.
- TASK IDS: `T` + exactly three digits, starting at `T001`, incrementing by one, GLOBALLY CONTIGUOUS
  ACROSS ALL PHASES — never restarted per phase, never with a gap. The ids in the skeleton below show
  the shape only; renumber from T001 for the real task count.
- No lettered suffixes (`T017a`, `T024a`). 001 has them because tasks were inserted after the fact;
  a freshly authored file never needs one.
- Task ids are FOLDER-SCOPED and collide with other specs BY DESIGN (002 T010 and 001 T010 both exist).
  Every cross-spec reference must therefore be folder-qualified — write `<PRIOR> T010`, never a bare
  `T010`. Bare ids inside this file always mean this folder.
- TAG ORDER: in story and polish phases the tags are `[P]` then `[Story]` —
  `- [ ] T031 [P] [US2] …`, `- [ ] T054 [POL] [P] …` when POL carries `[P]`. In the FOUNDATIONAL phase
  the order is INVERTED to `[FND] [P]` (`- [ ] T010 [FND] [P] …`). Both real files do this; reproduce
  it, do not "fix" it. Phase 1 Setup tasks carry `[P]` only and NO story tag.
- `[P]` marks a task touching different files with no dependency on an unfinished sibling. A migration
  that other tasks' models need, or a controller sharing a file with another task, is not `[P]`.
- Every task is one imperative clause. A task that implements or verifies a requirement ends with a
  trailing citation parenthetical; a test task ends with its backticked test path, optionally plus an
  SC id — e.g. ``(`tests/Feature/FooTest.php`, SC-<BLOCK+3>)`` or `(FR-<BLOCK+14>)`. Setup,
  foundational and UI-plumbing tasks MAY end in plain prose; 002's T005, T014 and T019 do, so do not
  mint a citation just to decorate a bullet. Name concrete artifacts in backticks: files, classes,
  tables, columns, routes, config keys.
- CITE, NEVER DEFINE. Requirement ids exist only in spec.md. Traceability cites are bare trailing
  parentheticals: `(FR-214)`, `(SC-203)`, `(NFR-201, WCAG 2.2 AA)`, `(FR-155/156)` for a pair,
  `(FR-170–174)` for a range (en dash), `(clarification 2)` for a settled question. Never `(FR-155/FR-156)`.
  For folder `<NNN>` the block start is `<BLOCK>` = (`<NNN>` − 1) × 100, so ids run FR-<BLOCK>,
  FR-<BLOCK+1>, … — derive them, never hardcode 100 or 200.
- COVERAGE: every FR id in spec.md must be reachable from at least one task here or one contract rule,
  and every SC id should be exercised by a test task or a polish gate. Diff the id sets before finishing.
- TERMINOLOGY: the actor is **Talent** (and HR), never "Candidate". `candidate_profiles` /
  `candidate_profile_id` may appear ONLY as persistence names in backticks; never imply a rename.
  Route/page paths that already live under `resources/js/pages/candidate/` stay as they are.
- `## Dependencies & Execution Order` is a `- ` bullet list of bold-led rules, followed by a
  `### Parallel Opportunities` subsection (also bullets). In these bullets `P<n>` written next to a
  phase word means the PHASE (`Setup (P1) → Foundational (P2)`, `Polish (P<last>)`), while
  `**P1 stories**` means the PRIORITY band — both real files use the notation this way; keep it.
- `## Implementation Strategy` is a numbered list of 4–5 short lines: setup+foundational, then each
  priority band with the demo it unlocks, then the polish gates "enforced throughout".
- Typography: em dash (—) as the prose/heading separator; en dash (–) in numeric and id ranges
  (`US1–US8`, `150–300ms`, `steps 1–10`, `FR-170–174`); the Unicode arrow → for flows and derivations
  (`migrations → services → endpoints → UI`); `≤` `≥` `≈` for bounds; `↔` for a bidirectional pairing;
  `⚠️` only on the Phase 2 warning line, exactly once; no `🎯` anywhere. Never `--`, never `->`.
- ZERO markdown links in this file. The one link per spec folder is plan.md's `[spec.md](./spec.md)`.
  Reference siblings as bare or backticked filenames (`quickstart.md`, `data-model.md`, `contracts/`).
- Wrapping is NOT uniform here. Setup, Foundational and Polish task bullets may hard-wrap near 100
  columns, continuing with a TWO-SPACE indent under the checkbox text, as do `- ` bullets in the tail
  sections. But **story-phase task bullets and every `**Goal**` / `**Independent Test**` /
  `**Checkpoint**` line stay on ONE physical line however long** — 002's run to 189 columns, and 39
  of its non-blank lines exceed 109.
<!-- END RULES -->

<!-- TEMPLATE (emit from here; substitute every <TOKEN>) -->
# Tasks: <FEATURE_NAME>

**Input**: Design documents from `specs/<NNN>-<SLUG>/`
**Prerequisites**: plan.md, spec.md (+ Clarifications <DATE>), research.md, data-model.md, contracts/
**Tests**: Included — constitution Quality Gates make perf/a11y/security/AI/tests mandatory.
**Depends on <PRIOR>**: reuses the <PRIOR> foundation (<what is inherited: schema, auth/roles,
matching layer, SSR/SEO>). Where <PRIOR> tasks already deliver a prerequisite, it is noted rather than
duplicated.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: parallelizable (different files, no dependency)
- **[Story]**: US1–US<STORY_COUNT> per spec; FND = foundational; POL = polish/cross-cutting
- Paths: `app/`, `database/migrations/`, `resources/js/`, `routes/`, `config/`, `tests/`

---

## Phase 1: Setup

- [ ] T001 [P] <Add tokens/config this feature needs to `config/<NAME>.php` and `.env.example`
  (<which keys>)>.
- [ ] T002 [P] <Install/register the one package this feature adds (`<vendor/package>`) and wire its
  providers>.
- [ ] T003 [P] <Enable the background process this feature depends on (queue worker, `schedule:work`)>.
- [ ] T004 [P] <Add the missing UI primitives to `resources/js/components/ui` (gaps named in the design
  system)>.

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ No user story work begins until this phase is complete.**

- [ ] T005 [FND] Migration: extend `<existing_table>` (`<new_column>`, `<new_column>`) and
  `<existing_table_2>` (`<new_column>`, `<flag_column>` default false) per data-model.md.
- [ ] T006 [FND] Migrations + models: `<new_table_1>`, `<new_table_2>`, `<new_table_3>`
  (+ indexes/uniques per data-model.md).
- [ ] T007 [FND] [P] `<CoreService>` (SINGLE source of the <invariant> rule) in
  `app/Services/<Domain>/` (FR-<BLOCK+14>).
- [ ] T008 [FND] [P] `<Interface>` + provider adapter + `<QueuedJob>` writing `<new_table_1>` (cached).
- [ ] T009 [FND] [P] Authorization policies: <resource> access (logged via `<audit_table>`), <resource>
  privacy, <resource> management; RBAC per role (extends <PRIOR>).
- [ ] T010 [FND] [P] Apply design-system baseline: theme tokens wired, <the primitives from T004>
  available to feature pages.

**Checkpoint**: Foundation ready — user stories can proceed.

---

## Phase 3: User Story 1 — <short goal for the first P1 story> (Priority: P1)

**Goal**: <One sentence: what the Talent or HR actor can now do, in present tense.>
**Independent Test**: <Seeded precondition> → <observable pass condition, stated as a checkable fact>.

- [ ] T011 [P] [US1] Feature test: <behaviour under the happy path and its negative case>
  (`tests/Feature/<Name>Test.php`, SC-<BLOCK>).
- [ ] T012 [P] [US1] Feature test: <the boundary or grounding assertion this story must not regress>
  (`tests/Unit/<Name>Test.php`, SC-<BLOCK+1>).
- [ ] T013 [US1] `<Service>` (<what it computes, and from which <PRIOR> capability>) + <configurable
  threshold or weights> (FR-<BLOCK>/<BLOCK+1>).
- [ ] T014 [US1] `<Controller>` `<METHOD> /<route>` per contracts/<slice>.md; <side effect, e.g. queues
  `<Job>`> (FR-<BLOCK+2>).
- [ ] T015 [P] [US1] <Page or component> UI (`resources/js/pages/<page>.tsx`): <the states it must
  render, including empty/error>; SSR shell + async <expensive part> (NFR-<BLOCK>).

**Checkpoint**: <capability now demoable> live for <actor>.

---

## Phase 4: User Story 2 — <short goal for the second P1 story> (Priority: P1)

**Goal**: <One sentence.>
**Independent Test**: <precondition> → <pass condition>.

- [ ] T016 [P] [US2] Unit test: <rule suite covering every documented example + boundaries>
  (`tests/Unit/<Name>Test.php`, SC-<BLOCK+2>).
- [ ] T017 [P] [US2] Feature test: <persistence/audit assertion — what must be stored alongside the
  result> (`tests/Feature/<Name>Test.php`, SC-<BLOCK+3>).
- [ ] T018 [US2] `<METHOD> /<route>` controller + `<column>` persistence (FR-<BLOCK+10>).
- [ ] T019 [US2] Server-side <builder> (<the transformation, applying `<CoreService>` from T007>)
  feeding <which page props> (FR-<BLOCK+11>/<BLOCK+12>).
- [ ] T020 [P] [US2] `<Component>` (`resources/js/components/<component>.tsx`): <primary value>,
  <secondary/original value>, <unavailable fallback>.

**Checkpoint**: <capability> correct and auditable.

---

## Phase 5: User Story 4 — <short goal> (Priority: P2)

**Goal**: <One sentence.>
**Independent Test**: <precondition> → <pass condition>.

- [ ] T021 [P] [US4] Feature test: <boundary values> map to <the documented bands/states>
  (`tests/Feature/<Name>Test.php`, SC-<BLOCK+8>).
- [ ] T022 [P] [US4] Feature test: <the default that must NOT fire automatically> unless
  `<flag_column>` (`tests/Feature/<Name>Test.php`, SC-<BLOCK+7>).
- [ ] T023 [US4] `<Job>`: compute <score/derivation> (global default + per-<entity> weights) and set
  `<derived_column>`/`<derived_column_2>` (FR-<BLOCK+40>/<BLOCK+51>).
- [ ] T024 [US4] `<Controller>` `GET /<route>` (filter by <facet>, sort per FR-<BLOCK+54>) +
  <explanation endpoint>; <sensitive read> writes `<audit_table>`.
- [ ] T025 [P] [US4] <Dashboard> UI (`resources/js/pages/<area>/<page>.tsx`): `<Table>` (sortable,
  `aria-sort`), <filters>, <badge>, <breakdown>, virtualized/paginated (NFR-<BLOCK+1>).

**Checkpoint**: <capability> with explainable, grouped results.

---

## Phase 6: User Story 3 — <short goal> (Priority: P3)

**Goal**: <One sentence.>
**Independent Test**: <precondition> → <pass condition>.

- [ ] T026 [P] [US3] Feature test: <classification or scheduling assertion, including the disallowed
  outcome> (`tests/Feature/<Name>Test.php`, SC-<BLOCK+10>).
- [ ] T027 [US3] `<Controller>` `POST /<route>` (<inputs>) → <state change> + creates `<new_table_3>`
  row with `<scheduled_column>` (FR-<BLOCK+55>/<BLOCK+56>).
- [ ] T028 [US3] `<ScheduledSweep>` job sending/processing due `<new_table_3>` rows
  (in-app/email/optional push).
- [ ] T029 [P] [US3] `<Dialog>` component (confirm, <reason select>, <preview/edit>, cancel; not
  X-only) (NFR-<BLOCK+1>, WCAG 2.2 AA).

**Checkpoint**: <capability> captured and surfaced.

---

## Phase <LAST>: Polish & Cross-Cutting

- [ ] T030 [POL] <Analytics endpoint> `GET /<route>` (<the aggregate metrics>), no private data
  (FR-<BLOCK+60>); lazy-loaded.
- [ ] T031 [POL] [P] Accessibility pass (axe zero-violation gate) across <the pages this feature adds>;
  keyboard + screen-reader audit (NFR-<BLOCK+1>, WCAG 2.2 AA).
- [ ] T032 [POL] [P] Performance pass (Lighthouse CI): <public route> LCP < <budget>s; async <AI work>;
  lazy analytics; virtualized tables; no CLS (NFR-<BLOCK>, SC-<BLOCK+12>).
- [ ] T033 [POL] GDPR: deletion cascades to <embeddings, derived rows, AI-derived data>; data export
  (FR-<BLOCK+74>).
- [ ] T034 [POL] [P] <Sensitive-access> logging verified end-to-end + <extra verification> enforced
  (FR-<BLOCK+73>).
- [ ] T035 [POL] AI degradation E2E: disable AI → <suggestions empty, scoring falls back>; browse/apply
  still work (FR-<BLOCK+43>, NFR-<BLOCK+3>).
- [ ] T036 [POL] Design-system conformance sweep: motion <lo>–<hi>ms & reduced-motion honoured, glass
  only where specified, red reserved for primary CTAs (docs/design-system).
- [ ] T037 [POL] Run quickstart.md verification (steps 1–<n>) end-to-end.

---

## Dependencies & Execution Order

- **Setup (P1) → Foundational (P2)** blocks all stories.
- **P1 stories**: US1, US2 — the <feature> MVP; buildable in parallel after Foundational (US2 needs
  `<CoreService>` T007; US1 needs <PRIOR> <inherited capability>).
- **P2 stories**: US4 (needs <which earlier story's output>).
- **P3 stories**: US3 (<what it additionally needs, e.g. scheduler>).
- **Polish (P<LAST>)**: <a11y/perf/GDPR> gates validated continuously, finalized here.

### Parallel Opportunities
- All `[P]` Setup/Foundational tasks run in parallel.
- After Foundational: US1/US2 tracks proceed in parallel; within a story, migrations → services →
  endpoints → UI, with `[P]` tests/UI concurrent.

## Implementation Strategy
1. Setup + Foundational.
2. US1 + US2 (P1) → validate → demo (<the demoable MVP slice in a few words>).
3. US4 (P2) → independently testable.
4. US3 (P3).
5. Polish gates (<a11y/perf/GDPR/AI-fallback/design-conformance>) enforced throughout.

<!-- END TEMPLATE -->
