<!-- AUTHORING RULES (do not emit into the generated file) -->
- Tokens used below: `<NNN>` is the three-digit folder number, `<PRIOR>` the folder this feature
  builds on (`001`, for 002). `<FEATURE_NAME>` is the FULL feature title spec.md's H1 carries,
  INCLUDING any `(<AUDIENCE>)` parenthetical — 002's is `Vacancy Page (Talent & HR)` — and is used by
  spec.md, plan.md and tasks.md. `<SHORT_NAME>` is that same title with the audience parenthetical
  STRIPPED — `Vacancy Page` — and is what this file, research.md and data-model.md use
  (`# Phase 1 Data Model: Vacancy Page`).
- NO YAML frontmatter. Line 1 is the single H1 `# Quickstart: <SHORT_NAME> (local dev & verification)`,
  then one blank line. Nothing precedes the H1. `(local dev & verification)` is the ONLY parenthetical
  this H1 carries: 002 reads `# Quickstart: Vacancy Page (local dev & verification)`, never
  `Vacancy Page (Talent & HR) (local dev & verification)`.
- Exactly four `##` sections, in this order: `## Prerequisites`, the setup heading (next rule),
  `## Run`, `## Verify (maps to Success Criteria)`.
- The setup heading is a CONDITIONAL delta qualifier (conventions.md §6): emit
  `## Setup (on top of <PRIOR> setup)` when this feature genuinely extends a prior spec (002's case);
  emit the plain `## First-time setup` when there is no predecessor (001's case — a standalone feature
  omits the delta qualifier rather than writing "n/a"). Choose one; never emit both.
- Never use 001's older Verify wording `## Verify the feature (maps to Success Criteria)` — 002 is
  canonical there. Do NOT add a trailing `## Notes` section (001 has one; 002 dropped it and folded
  those caveats into Prerequisites — follow 002).
- Prerequisites: one prose line
  `Same as <PRIOR> (PHP 8.4, Composer, Node, Postgres+pgvector or SQLite). Additionally:` followed by a
  `- ` bullet list of ONLY what THIS feature adds — new env keys, new config files, extra background
  processes. Never restate 001's toolchain as bullets. If the feature adds nothing, write the single
  line `Same as <PRIOR> — no new prerequisites.` and emit no bullet list.
- Each Prerequisites bullet is `- <THING> (<why it is needed>).` — the thing this feature adds plus the
  short parenthetical reason 002 attaches; drop the parenthetical when there is no genuine reason to
  state. The three usual kinds, as illustrations for the author only (do not copy them into the emit
  body): provider credentials in a named file, a new provider config file, and extra background
  processes — 002's are `OAuth credentials for Google + LinkedIn in \`.env\` (\`services.php\`)`,
  `Exchange-rate provider config in \`config/currency.php\` (+ API key if the chosen provider needs one)`
  and `Queue worker AND scheduler running (delayed decline notifications, rate refresh)`.
- Placeholders in the emit body are FLAT: exactly one level of angle brackets, `<LIKE_THIS>`. Never
  nest a bracket inside a bracket (`<A — e.g. B (<why>)>`) — the nested `>` survives substitution as
  stray punctuation. Guidance belongs in these rules, not inside the placeholder.
- Name every env/config artifact in backticks (`.env`, `config/currency.php`, `services.php`) and only
  name keys/files that plan.md, data-model.md, or research.md already introduce. Invent nothing here.
- Setup: exactly one ```bash fence. Only migrate/seed-class commands belong in it — never application
  code, scaffolding, or `composer install`/`npm install` (those are <PRIOR>'s job). Commands are
  left-aligned; each carries a right-hand `#` comment starting at a shared column (align the `#` of
  every comment in the fence). A long comment wraps onto continuation lines that are pure comment,
  indented to that same column.
- Setup comments say WHAT the command adds: on `php artisan migrate` list the new tables and then
  `+ <table>/<table> columns`; on `php artisan db:seed` start with `demo: ` and list the fixtures.
- Run: exactly one ```bash fence whose first line is `composer dev` with the comment
  `# serve + queue:listen + pail + vite` (this is the repo's canonical local command — concurrently runs
  `php artisan serve`, `queue:listen`, `pail`, and `vite`). Add further lines only for processes THIS
  feature genuinely needs (e.g. `php artisan schedule:work &`), each with a comment naming why.
  The address comment line `# App: http://127.0.0.1:8000   Vite: http://localhost:5173` (three spaces
  between the two) is a 001-only artifact: 002's Run fence is `composer dev` plus
  `php artisan schedule:work &` and nothing else. Do NOT emit it. If a reader genuinely needs the
  ports, it goes AFTER every command in the fence — as in 001 — never between two commands.
- Verify: a NUMBERED markdown list. Every step has the shape
  `<n>. **<Label> (SC-<id>)** — <clause>[; <clause>]….`
  Bold label first with the SC citation inside the bold, then ` — `, then one or more
  semicolon-joined clauses, then a closing period. The word `confirm` is OPTIONAL and may LEAD its
  clause rather than trail it: 002's step 3 opens `— Confirm original amount/currency/period + …`,
  and steps 5, 9 and 10 carry no `confirm` at all (`— Suggest AI filters; try to publish with an
  unapproved AI filter → blocked.`). Only 2 of 002's 10 steps use `; confirm `. Never force
  `; confirm ` into a step that reads better as a plain observable clause.
- `<Label>` is 1–3 words, sentence-case first word (`For You`, `Salary rounding`, `Match bands`,
  `Performance`, `Accessibility`).
- COVERAGE IS MANDATORY: every SC id defined in spec.md must appear in at least one Verify step. 001
  orphaned SC-008 (no step cites it) — that is a defect; never repeat it. Before finishing, list the SC
  ids in spec.md, list the ids cited here, and diff the two sets.
- A single step may prove two SC ids when one walkthrough covers both. Cite the pair slash-joined with
  no second prefix and the second element written out in full: `(SC-<BLOCK>/<BLOCK+1>)` → renders as
  `(SC-100/101)`. Never `(SC-100/SC-101)`, never a truncated second element.
- Cite SC ids only in this file. No FR/NFR ids, no clarification numbers, and no new ids — requirement
  ids are defined ONLY in spec.md; quickstart cites, never introduces. The ids are the three-digit ids
  spec.md already defined: read them off spec.md, never compute them. For reference the block start is
  `<BLOCK> = (<NNN> - 1) * 100` (ASCII hyphen and `*`, exactly as conventions.md §3 and SKILL.md write
  it), so folder `003` → block `200` and its ids run SC-200, SC-201, … . The block is a starting point,
  not a guarantee of contiguity: folder `001`'s block is `000` yet its ids start at `SC-001` — there is
  no `SC-000` — and 002's run `SC-100`–`SC-112`.
- Order the steps to follow spec.md's SC order. 002's ten steps run in exact id order, SC-100 → SC-112,
  which happens to land Performance (SC-112) last because it is the last criterion — not because of any
  "performance and accessibility go last" rule. Do not shuffle themed steps to the end.
- THE STEP COUNT AND THE THEMES ARE NOT FIXED. Drive the list from spec.md's actual SC list: one step
  per criterion, or one step per pair when a single walkthrough proves both. Never map a theme to a
  block offset — 002's SC-108/109/110 are Eligibility, Match bands and Decline, so a skeleton that
  assumes `<BLOCK+8>` is Accessibility would mis-cite and orphan real ids.
- Accessibility earns a Verify step ONLY when spec.md defines an accessibility SC (001 did: SC-006). In
  002 accessibility is NFR-101, so its quickstart has no accessibility step at all and the check lives
  in tasks.md as `T054 [POL] [P] Accessibility pass`. The same test applies to a provider-fallback
  step: emit it only when a fallback SC exists (001's SC-009; 002 has none).
- THE STEP COUNT IS LOAD-BEARING. tasks.md's final `[POL]` task cites the range explicitly —
  `Run quickstart.md verification (steps 1–<n>) end-to-end.` with an EN dash. If you add or remove a
  step, update that task in the same pass so `<n>` matches the last step number here.
- Typography: em dash (—) as the prose separator — in this file that means the ` — ` after each step's
  bold label; en dash (–) in numeric and id ranges (`steps 1–10`, `SC-<BLOCK>–<BLOCK+3>`); the Unicode
  arrow → for flows (`Open a vacancy → apply`). Never `--`, never `->`.
- Bounds: `≤` `≥` `≈` are for INCLUSIVE bounds and approximations only (`reflects the new state in
  ≤ 1s`, `rounded min ≤ rounded max`, `≈10k vacancies`). Core Web Vitals budgets are STRICT
  inequalities and keep plain ASCII `<`: `LCP < 2.0s` for a public page, `LCP < 2.5s`, `INP < 200ms`,
  `CLS < 0.1`. Writing `LCP ≤ 2.0s` is a defect — 002 says `LCP < 2.0s` in both spec.md and quickstart.
- Emoji and `·`: `·` only inside a band list a real file already writes that way. `⚠️` belongs to
  tasks.md (exactly one, on its Foundational-phase warning line) and never appears here. `🎯 MVP` is a
  001-only precedent — 002, which is canonical, has zero occurrences — so do not emit it anywhere.
- Heading typography differs per artifact; this file's `## ` headings carry no separator at all, so do
  not generalize the em-dash rule into them. For the record, the contrast to respect elsewhere:
  spec.md's story heading takes a spaced ASCII hyphen (`### User Story 1 - <Title> (Priority: P1)`),
  while tasks.md's phase heading takes an em dash
  (`## Phase 3: User Story 1 — <short goal> (Priority: P1)`), as do
  `### Functional Requirements — <Domain>` and
  `### Source Code (repository root) — additions to the <PRIOR> layout`. Never swap the two.
- ZERO markdown links in this file. The one link per spec folder is plan.md's `[spec.md](./spec.md)`.
  Refer to siblings as bare or backticked filenames (`tasks.md`, `contracts/`).
- Hard-wrap prose near 100 columns. Continuation lines align under the step's text: 3 spaces for
  single-digit markers (`1.` … `9.`), 4 spaces for two-digit markers (`10.` …); `- ` bullets use a
  two-space continuation indent. Wrapping is per-artifact, and every line inside a ```bash fence is
  EXEMPT — a command plus its aligned right-hand comment stays on one physical line however long.
- Every step must be executable by one human, in order, against a freshly seeded local app. If a step
  needs a fixture, that fixture must be in the `db:seed` comment above.
<!-- END RULES -->

<!-- TEMPLATE (emit from here; substitute every <TOKEN>) -->
# Quickstart: <SHORT_NAME> (local dev & verification)

## Prerequisites
Same as <PRIOR> (PHP 8.4, Composer, Node, Postgres+pgvector or SQLite). Additionally:
- <NEW_PREREQUISITE> (<WHY_THIS_FEATURE_NEEDS_IT>).
<… repeat one bullet per thing THIS feature adds — new credentials in a named file, a new config
file, an extra background process; delete this marker. If the feature adds nothing, delete the
bullets and the `Additionally:` clause, leaving the single line
`Same as <PRIOR> — no new prerequisites.` …>

## Setup (on top of <PRIOR> setup)
<… no predecessor? replace the heading above with the plain `## First-time setup`, then delete this
line …>
```bash
php artisan migrate            # adds <NEW_TABLE_1>, <NEW_TABLE_2>,
                               # <… one entry per new table, wrapped onto aligned comment continuation lines …>
                               # + <EXISTING_TABLE_1>/<EXISTING_TABLE_2> columns
php artisan db:seed            # demo: <SEEDED_FIXTURES_THIS_FEATURE_NEEDS>
```

## Run
```bash
composer dev                   # serve + queue:listen + pail + vite
<EXTRA_PROCESS_COMMAND>        # <WHY_THIS_FEATURE_NEEDS_IT> (dev)
<… repeat one line per extra process this feature genuinely needs; delete the line above and this
marker when `composer dev` alone is enough …>
```

## Verify (maps to Success Criteria)
1. **<Label> (SC-<ID>)** — As a <ACTOR: Talent | HR | guest> on <PAGE_OR_ROUTE>, <ACTION>; confirm
   <observable result stated as a checkable fact>.
2. **<Label> (SC-<ID_A>/<ID_B>)** — <action that exercises both criteria>; confirm <result for the
   first>, and <result for the second>.
3. **<Label> (SC-<ID>)** — Confirm <the values that must be retrievable, or must match a table
   documented in data-model.md or research.md>.
4. **<Label> (SC-<ID>)** — <ACTION> (idempotent under repeat); confirm <state change> and <what must
   NOT be exposed>.
5. **<Label> (SC-<ID>)** — <ACTION> → <blocked or gated outcome>; <who must approve first>.
<… one step per SC id spec.md defines, in spec.md's id order, or one step per pair when a single
walkthrough proves both. The five above are illustrative shapes, not a fixed set: add, drop and
relabel them freely, keep the numbering contiguous, then update tasks.md's
`Run quickstart.md verification (steps 1–<n>) end-to-end.` so `<n>` matches the last step here.
Delete this marker. …>
<n>. **Performance (SC-<ID>)** — Lighthouse <the public route this feature adds> (mobile); <ASYNC_WORK>
   loads async, not blocking initial render; <BUDGET> is met.
<… the two steps below are CONDITIONAL: emit an Accessibility step only if spec.md defines an
accessibility SC, and a Fallback step only if it defines a fallback SC. 002 defines neither — delete
whichever does not apply, together with this marker. …>
<n>. **Accessibility (SC-<ID>)** — Run axe on <the pages this feature adds>; confirm zero WCAG 2.2 AA
   violations.
<n>. **Fallback (SC-<ID>)** — Disable <the external provider> (config flag); confirm <the core flows
   still work> and results are labeled <NON_AI_OR_DEGRADED_LABEL>.
<!-- END TEMPLATE -->
