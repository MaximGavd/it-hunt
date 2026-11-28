<!-- AUTHORING RULES (do not emit into the generated file) -->
- This file is a **read-only reference**. Nothing in it is ever copied into `specs/<NNN>-<SLUG>/`.
  The per-artifact skeletons live in `references/templates/{spec,plan,research,data-model,quickstart,
  contract,tasks}.md`; never duplicate a skeleton here.
- Keep the `§1`–`§9` numbering and their order stable. `SKILL.md` cites `references/conventions.md §1`
  (folder naming) and `§2` (no git) by number; renumbering silently breaks those citations.
- Read this file **before** deriving the folder name and **again** during the step 6 self-check. Every
  bullet is a rule, not a suggestion.
- Where a rule is verified against a real file, the real line is quoted verbatim. Trust the quote over
  your memory of the convention. Where 001 and 002 disagree, **002 wins** — 002 declares itself the
  authority for overlapping surfaces:
  `> Where they overlap (apply flow, Match Score, HR pipeline), this spec is the more detailed authority`
- Tokens (`<NNN>`, `<SLUG>`, `<FEATURE_NAME>`, `<AUDIENCE>`, `<DATE>`, `<BLOCK>`, `<PRIOR>`) mean the
  same thing here as in every template. Substitute them consistently across the whole folder.
- Do not add sections. If a new cross-cutting convention appears, append it as `§10` rather than
  reflowing what exists.
<!-- END RULES -->

<!-- REFERENCE BODY (never emitted; the tokens below are vocabulary, not substitution sites) -->
# /spec-add — Shared Conventions

Cross-cutting conventions for every artifact in `specs/<NNN>-<SLUG>/`. Artifact-specific structure
lives in `references/templates/`. Canonical source of truth for all of it: `specs/002-vacancy-page/`,
with `specs/001-it-hunt-mvp/` as the older precedent.

Token vocabulary used throughout: `<NNN>` folder number · `<SLUG>` folder slug · `<FEATURE_NAME>`
feature title · `<AUDIENCE>` actor parenthetical · `<DATE>` `YYYY-MM-DD` · `<BLOCK>` id block start
(e.g. `200`) · `<PRIOR>` an earlier spec number (`001` / `002`).

---

## §1 — Folder naming: `specs/<NNN>-<SLUG>`

### Deriving `<NNN>`

`<NNN>` is the highest existing numeric prefix in `specs/` plus one, zero-padded to three digits.

```bash
ls -1 specs 2>/dev/null | grep -E '^[0-9]{3,}-' | grep -Ev '^[0-9]{8}-[0-9]{6}-' \
  | sed -E 's/^([0-9]+).*/\1/' | sort -n | tail -1
```

- Match `^[0-9]{3,}-` — three digits *or more*, so a future `1000-…` still counts.
- Exclude timestamp-style directories matching `^[0-9]{8}-[0-9]{6}-` (a `20260908-141530-scratch/`
  dir is not a spec number and must never become the max).
- **Force base 10.** In shell arithmetic and in most languages a leading zero means octal: `010` is
  ten here, not eight. Use `$((10#$max + 1))` in bash, `parseInt(s, 10)` in JS, `int(s, 10)` in
  Python. Getting this wrong first bites at `008 → 009`.
- Zero-pad the result back to three digits: `printf '%03d'`.
- Worked example of the derivation: with only `001-it-hunt-mvp` and `002-vacancy-page` present the
  command yields `002`, so the next folder is `003`. Re-run it; never assume this is still current.

### Deriving `<SLUG>`

Step 0 — take the feature's **short name**, and strip any trailing parenthetical audience qualifier.
`<AUDIENCE>` belongs in the `spec.md` H1, never in the slug.

Then:

1. Lowercase.
2. Map **every** non-alphanumeric character to a single SPACE (`—`, `&`, `/`, `(`, `)`, `-`, `.` all
   become spaces), then collapse runs of spaces.
3. Drop stop-words:
   `i a an the to for of in on at by with from is are was were be been being have has had do does
   did will would should could can may might must shall this that these those my your our their
   want need add get set`
4. Keep a remaining word if it is **≥ 3 characters** OR it appeared **ALL-CAPS** in the original
   string (the acronym rule — this is what keeps `IT`, `AI`, `HR`, `CV`, `SEO`).
5. Join the **first 3** survivors with `-`. Use 4 only when **exactly 4** survive.
6. Fallback: if step 3–4 leave nothing, join the first 3 cleaned pieces from step 2.
7. Truncate the whole `<NNN>-<SLUG>` string to **244 bytes** (leaves headroom under the 255-byte
   filename limit for editor and OS sidecar files). Truncate on a `-` boundary, never mid-word.

### The rule reproduces both existing folders — verified

| Input (short name) | After steps 1–4 (survivors) | First 3 | Folder | Real folder | ✅ |
|--------------------|-----------------------------|---------|--------|-------------|:--:|
| `IT-Hunt MVP — AI-First IT Recruitment Platform` | `it` (ALL-CAPS `IT`), `hunt`, `mvp`, `ai` (ALL-CAPS `AI`), `first`, `it`, `recruitment`, `platform` | `it`, `hunt`, `mvp` | `it-hunt-mvp` | `001-it-hunt-mvp` | ✅ |
| `Vacancy Page` | `vacancy`, `page` | `vacancy`, `page` (only 2 survive → join both) | `vacancy-page` | `002-vacancy-page` | ✅ |

**Yes — the rule reproduces `001-it-hunt-mvp` and `002-vacancy-page`**, but only with step 0 applied.
002's `spec.md` H1 is `# Feature Specification: Vacancy Page (Talent & HR)`; without stripping
`(Talent & HR)` the survivors are `vacancy`, `page`, `talent`, `hr` (kept by the acronym rule) —
exactly 4 — and the rule would yield `vacancy-page-talent-hr`, which is not the real folder. Strip
the audience parenthetical first, always.

### Refusing to overwrite

If `specs/<NNN>-<SLUG>/` already exists — for any reason, even empty — **stop and ask the user.**
Never write into it, never merge, never pick `<NNN>+1` silently. An existing directory means either
the number derivation is wrong or someone is mid-flight; both need a human.

If the user supplied an explicit number or slug, honour it, then still run the existence check.

---

## §2 — No git operations, and what `**Feature Branch**` really means

/spec-add runs **no git commands**: no `git checkout`, no `git branch`, no `git switch`, no
`git add`, no `git commit`, no `git stash`, no `git worktree`. The one permitted read is recovering
the constitution from history (`git show HEAD:.specify/memory/constitution.md`), which mutates
nothing. `git status --short` as a scope check in step 6 is also read-only and expected.

`spec.md` line 3 carries a field that looks like a git branch and is not one:

```markdown
**Feature Branch**: `002-vacancy-page`
```

and `plan.md` line 3 repeats it as `**Branch**`, on one pipe-delimited line. In 002 that line reads
`**Branch**: \`002-vacancy-page\` | **Date**: 2026-07-14 | **Spec**: [spec.md](./spec.md)`; emit it in
token form, with `<DATE>` being **today's** date, never 002's:

```markdown
**Branch**: `<NNN>-<SLUG>` | **Date**: <DATE> | **Spec**: [spec.md](./spec.md)
```

**These name the `specs/` folder, not a real branch.** The field is vestigial Spec-Kit scaffolding.
The live branches in this repo are `dev`, `spec-kit-implement`, and `origin/search-by-company` —
**not one of them matches any `specs/` folder name**, and none ever has. So:

- Emit `**Feature Branch**: \`<NNN>-<SLUG>\`` and `**Branch**: \`<NNN>-<SLUG>\`` verbatim — the folder
  name, backticked.
- Do **not** create a branch to make the field true.
- Do **not** "fix" the field to the current branch name, and do not rename it. A future reader will be
  tempted to; this paragraph exists to stop that. It is a folder label with a legacy name.

---

## §3 — ID allocation

### The block

```text
block = (<NNN> - 1) * 100
```

| Folder | `<BLOCK>` | Functional | Non-functional | Success criteria |
|--------|-----------|------------|----------------|------------------|
| `001` | `000` | `FR-001`–`FR-046` | `NFR-001`–`NFR-007` | `SC-001`–`SC-009` |
| `002` | `100` | `FR-100`–`FR-174` | `NFR-100`–`NFR-103` | `SC-100`–`SC-112` |
| `003` | `200` | `FR-2xx` | `NFR-2xx` | `SC-2xx` |
| `<NNN>` | `<BLOCK>` | `FR-<BLOCK>`+ | `NFR-<BLOCK>`+ | `SC-<BLOCK>`+ |

Always three digits. Never carry a `<BLOCK>` as a literal into a template — derive it.

### Bands within the block

**One 10-wide band per `### Functional Requirements — <Domain>` subsection, each starting on a round
ten, contiguous within the band, with headroom left for insertion.** 002's actual layout:

```text
### Functional Requirements — Talent / Personalization        FR-100 FR-101 FR-102
### Functional Requirements — Salary Currency & Display       FR-110 … FR-117
### Functional Requirements — Wishlist                        FR-120 FR-121 FR-122
### Functional Requirements — Salary Proposal & Apply         FR-130 … FR-134
### Functional Requirements — HR Vacancy Management & Filters FR-140 … FR-144
### Functional Requirements — Applicant Management & Decisions FR-150 … FR-156
### Functional Requirements — HR Analytics                    FR-160
### Functional Requirements — Authentication & Security       FR-170 … FR-174
```

`NFR-` and `SC-` run as one contiguous sequence from `NFR-<BLOCK>` / `SC-<BLOCK>` — no domain bands.

### No lettered suffixes when authoring

001 used **20-wide** bands numbered with no gaps (`FR-001`–`FR-011`, then `FR-020`, then `FR-040`).
When guest apply had to be added *adjacent to* `FR-007`, there was no free number beside it, so it
became a retrofit:

```markdown
- **FR-007a**: Visitors MUST be able to apply as a guest using only an email and a resume, without
```

001's tasks show the same scar: `T017a`, `T018a`, `T024a`, `T037a`, `T037b`, `T049a`, `T059a`.
**Never author a lettered id.** 10-wide bands starting on a round ten make the retrofit unnecessary —
a new salary requirement in 002 would simply be `FR-118`.

### Only `spec.md` defines ids

`spec.md` is the sole place an `FR-`/`NFR-`/`SC-` id is *introduced*. `plan.md`, `research.md`,
`data-model.md`, `contracts/*.md`, `quickstart.md`, and `tasks.md` **cite** ids and never mint one.

Traceability cites are bare trailing parentheticals, exactly these shapes:

```text
(FR-214)                     single id
(SC-203)                     single id
(NFR-201, WCAG 2.2 AA)       id plus an external standard
(FR-155/156)                 a pair — slash, second id short-form, no repeated prefix
(FR-170–174)                 a range — EN DASH
(clarification 2)            an ordinal into spec.md's ## Clarifications list
```

Real examples, quoted verbatim from 002:
`- unique(\`candidate_profile_id\`,\`vacancy_id\`) — idempotent save (SC-105)` (`data-model.md:45`);
`  computed at read time and the display rate+timestamp are captured (FR-112/117).` (`:72`);
`## Security (FR-170–174)` heads a contract section. Note that plenty of real lines carry **no** cite
at all — `- Index: (\`base_currency\`,\`quote_currency\`,\`fetched_at\` desc)` (`:33`) is uncited.
Cite where a line implements a requirement; do not mint a cite to decorate every bullet.

### Task ids

- `T` + three digits, from `T001`, **globally contiguous** across all phases — 002 runs `T001`–`T060`
  with no gaps and no letters.
- Folder-scoped: `T001` in `003` is unrelated to `T001` in `002`. When referring across folders,
  qualify it — 002's tasks say `**Depends on 001**` and "Where 001 tasks already deliver a
  prerequisite, it is noted rather than duplicated," never a bare `T005`.
- Ordered by phase, phases ordered by priority. Ids never renumber after the fact.

---

## §4 — Terminology (decision D3)

| Layer | Term | Never write |
|-------|------|-------------|
| Spec prose, UI, requirement text, user stories | **Talent** | "Candidate" as an actor |
| Hiring side | **HR** / **Employer** (`HR/Employer` when one actor) | — |
| Persistence: table | `candidate_profiles` | `talent_profiles` |
| Persistence: foreign key | `candidate_profile_id` | `talent_id` (in persistence artifacts) |
| Contract auth annotation | `(auth: talent)`, `(auth: hr)` | `(auth: candidate)` |
| Entity in prose | PascalCase singular — `WishlistItem`, `ExchangeRate` | plural or snake_case |
| Table heading in `data-model.md` | snake_case plural — `### wishlist_items` | PascalCase |

The `talent_id` ban is scoped to **persistence artifacts** — `data-model.md`, `contracts/`, and any
migration or task naming a column. Canonical 002 does write `talent_id` once in spec.md's prose:
`- **WishlistItem**: \`talent_id\`, \`vacancy_id\`, \`created_at\`` (`spec.md:373`), while
`data-model.md` calls the same column `candidate_profile_id`. That inconsistency is a wart, not a
convention: in a new spec use `candidate_profile_id` in **both** places.

002 is consistent about this: `## POST /wishlist/{vacancy}  (auth: talent) — save (idempotent)` in
the contract, `- **FR-110**: Talent MUST be able to select a preferred currency (MDL, EUR, USD)…` in
the spec, and `- \`id\`, \`candidate_profile_id\` → candidate_profiles, \`vacancy_id\` → vacancies` in
the data model — Talent in the prose, `candidate_profile_id` in the schema, in the same feature.

One exception worth knowing: 002's `### Key Entities` still writes
`- **UserPreference / CandidateProfile (extended)**:` because `CandidateProfile` is the literal 001
model class name. Keep a real class name as it is; that is a code identifier, not an actor.

**`plan.md` MUST carry a terminology pinning paragraph.** This is a **new convention introduced with
this skill** — it has no precedent in 001 or 002, so do not go looking for it there. Emit it under
`## Project Structure`, immediately after `**Structure Decision**`. Wording is yours; it must make
both halves explicit (Talent is the spec/UI term; nothing is renamed). For example:

```markdown
**Canonical terminology**: The spec/UI actor term is **Talent** (never "Candidate") — it is what
this feature's screens, contracts (`auth: talent`), and requirement text use. Persistence names are
unchanged: the table stays `candidate_profiles` and the foreign key stays `candidate_profile_id`,
carried over from <PRIOR>. No table, column, or namespace rename is implied by the terminology —
existing code paths keep their names; only user-facing and spec language says Talent.
```

The "no rename implied" clause is the load-bearing half. A spec that says "Talent" without it reads
as a migration order, and someone will write that migration.

---

## §5 — Typography

Verified counts across `specs/`: 137 `—`, 113 `→`, 31 `–`, 12 `≥`, 12 `≤`, 6 `✅`, 5 `·`, 4 `≈`,
2 `⚠️`, 1 `🎯`. All are literal Unicode — never HTML entities, never `&mdash;`, never ASCII `--`.

**ASCII hyphen `-` — the one heading that is NOT an em dash.** `spec.md` story headings use a
spaced ASCII hyphen; every other heading separator is an em dash. Getting this backwards breaks
verbatim heading match on every story in the file:

```markdown
### User Story 1 - Personalized "For You" vacancy with match explanation (Priority: P1)
```

**Em dash `—`** — prose and every other heading separator, spaced:

```markdown
# Feature Specification: Vacancy Page (Talent & HR)
### Functional Requirements — Salary Currency & Display
## Phase 4: User Story 2 — Salary in preferred currency (Priority: P1)
### Source Code (repository root) — additions to the 001 layout
It reuses 001's stack, embedding/matching layer, and data model — extending rather than duplicating them.
```

**En dash `–`** — numeric ranges and id ranges only, unspaced:

```markdown
a 0–100 Match Score with bands
90–100 Excellent, 80–89 Strong, 70–79 Good, 55–69 Potential, 40–54 Weak, 0–39 Does Not Meet
~10–14 additional screens/surfaces
US1–US8 per spec; FND = foundational; POL = polish/cross-cutting
## Security (FR-170–174)
Run quickstart.md verification (steps 1–10) end-to-end.
```

**Arrow `→`** (never `->`) — flow, mapping, and FK targets:

```markdown
- `id`, `vacancy_id` → vacancies
- Q: … → A: Support both — guests apply with email + CV …
Rounded min == max → display a single amount (not a zero-width range).
redirect legacy `/services` → `/jobs`
2. US1 + US2 + US3 (P1) → validate → demo
```

`⇒` appears twice, both in 001 (`quickstart.md`, `tasks.md` — `absent keys ⇒ fallback`). Do not
imitate it; use `→`.

**Math and separators, kept as Unicode:**

```markdown
LCP < 2.5s, INP < 200ms, CLS < 0.1        (plain ASCII < is correct for strict inequality)
Lighthouse ≥ 95 (mobile)
rounded min ≤ rounded max
reflects the new state in ≤ 1s
~10k vacancies / ~50k profiles          (002 uses ASCII ~; 001 used ≈ — prefer 002's ~)
90–100 Excellent · 80–89 Strong · 70–79 Good · 55–69 Potential · 40–54 Weak · 0–39 Does Not Meet
```

`·` is the separator inside a single-line enumeration (the Match Score band line in
`data-model.md`); `✅` marks a verified row in a `research.md` worked-example table.

**`⚠️` — exactly one per `tasks.md`**, on the Foundational phase warning, bold, verbatim in both
existing specs:

```markdown
**⚠️ No user story work begins until this phase is complete.**
```

**`🎯 MVP` — do NOT emit.** 001 put it on its first P1 story phase heading; canonical 002 contains
zero `🎯`. 002 wins, so a new spec omits the marker. The 001 heading it came from
(`User Story 1 — Candidate finds & applies`) is also pre-decision wording — "Candidate" as an actor
must never be imitated (§4). A new first-P1 phase heading is simply:

```markdown
## Phase 3: User Story 1 — <short goal> (Priority: P1)
```

**Wrapping — per artifact, not global.** `spec.md`, `plan.md`, `research.md` and `quickstart.md`
hard-wrap prose near **100 columns**, with continuation lines under a list item indented **two
spaces** to align under the text, not under the bullet (three spaces under a numbered item, to clear
`1. `). `tasks.md` is different: its task bullets and its `**Goal**` / `**Independent Test**` /
`**Checkpoint**` lines stay on **one physical line however long** — 39 non-blank lines in 002's
`tasks.md` exceed 109 columns and most do not end in a path. Setup, Foundational and Polish bullets
there may wrap; story-phase bullets do not.

```markdown
- **FR-112**: System MUST convert using `converted = original × rate`, using the **latest cached rate at
  view time**, and MUST store the rate used and its timestamp for that display; the original salary and
  currency MUST remain the authoritative, unmodified value.
```

Never wrapped, in any artifact: markdown table rows, anything inside a fenced block, box-drawing
tree lines, and the `- Q: … → A: …` clarification bullets (002's run 122–283 columns, one line
each).

**Checkboxes** — a completed box is a **capital** `X`: `- [X] T001 [P] Add brand tokens…`. /spec-add
never writes one. Every box it emits is `- [ ]` (decision D1).

**Structural rules** — no YAML frontmatter in any spec artifact. Line 1 is a single H1, line 2 is
blank. No H3 inside a `contracts/*.md` file (H2 endpoint headings only).

---

## §6 — Cross-file invariants

These are mechanically checkable. Check them all in step 6.

1. **`plan.md`'s Documentation tree lists exactly the emitted files — no more, no fewer.** It is a
   a fenced `text` block under `### Documentation (this feature)`, box-drawing characters, with
   aligned `#` comments:

   ```text
   specs/002-vacancy-page/
   ├── plan.md              # This file
   ├── source-brief.md      # Original stakeholder brief (verbatim)
   ├── research.md          # Phase 0: decisions (rate source, rounding, OAuth, scheduling, privacy)
   ├── data-model.md        # Phase 1: new tables + extensions to 001 entities
   ├── quickstart.md        # Phase 1: run & verify this feature locally
   ├── contracts/           # Phase 1: API contracts
   │   ├── salary.md        #   currency preference + conversion/rounding
   │   …
   └── tasks.md             # Phase 2: /spec-add output (created later)
   ```

   `spec.md` is intentionally absent from the tree (`plan.md` links it in the header instead). Drop
   the `source-brief.md` row when there is no brief — 001's tree has no such row.

2. **Every `SC-` id appears in ≥ 1 numbered `quickstart.md` Verify step.** 002 satisfies this: 13
   ids (`SC-100`–`SC-112`) across 10 steps, e.g.
   `2. **Salary rounding (SC-102/103)** — View a MDL vacancy as EUR; …`.
   001 **violates** it — `SC-008` (mobile completability) is cited nowhere in its quickstart. Follow
   002. Grouping two ids in one step is fine; omitting one is a defect.

3. **Every `FR-` id is traceable from ≥ 1 task or contract rule.** Cite it in the trailing
   parenthetical: `- [ ] T038 [US5] \`POST/DELETE /wishlist/{vacancy}\` (idempotent) + \`GET /wishlist\`
   page controller (sort/filter/remove/apply) (FR-120/121).`

4. **`## Clarifications` bullet ORDER is load-bearing.** `research.md` cites decisions by **ordinal**,
   not by content: `(clarification 2)`, `(clarification 3)`, `**off by default**, enabled only
   per-vacancy by HR (\`auto_reject_enabled\`, clarification 4 + FR-151, SC-108)`. In 002, bullet 1 is
   guest apply, 2 is the exchange rate, 3 is Match Score weights, 4 is auto-rejection, 5 is LinkedIn —
   and every citation in `research.md`, `plan.md`, `data-model.md`, and `contracts/auth.md` matches
   that order. Write the bullets **in the order the questions were asked** and never reorder them
   afterwards; reordering silently corrupts every ordinal cite in the folder.

5. **Exactly one markdown link in the whole folder** — `plan.md` line 3's `[spec.md](./spec.md)`.
   Verified: `grep -rnoE '\[[^]]+\]\([^)]+\)' specs/` returns exactly two hits repo-wide, one per
   folder. Every other cross-reference is a bare or backticked filename: `see \`source-brief.md\``,
   `per data-model.md`, `Run quickstart.md verification`, `(preserved in \`source-brief.md\`)`.
   No link to `docs/`, no anchor links, no reference-style links.

6. **Delta qualifiers are conditional.** Emit these **only** when the feature genuinely overlaps
   `<PRIOR>`; a standalone feature omits each one entirely rather than writing "n/a":

   | Artifact | Conditional element |
   |----------|---------------------|
   | `spec.md` | `**Relationship to <PRIOR>**: …` bold line + paragraph after `**Input**` |
   | `spec.md` | `### Key Entities *(extends the <PRIOR> data model)*` — the italic qualifier |
   | `plan.md` | `### Source Code (repository root) — additions to the <PRIOR> layout` |
   | `quickstart.md` | `## Setup (on top of <PRIOR> setup)` |
   | `tasks.md` | `**Depends on <PRIOR>**: reuses the <PRIOR> foundation …` |

   002 emits all five; 001, having no predecessor, emits none — its headings are the plain
   `### Source Code (repository root)`, `## First-time setup`, `### Key Entities`.

7. **The last polish task cites the real quickstart step range.** 002:
   `- [ ] T060 [POL] Run quickstart.md verification (steps 1–10) end-to-end.` — and its quickstart
   has exactly 10 steps. Count them; do not guess the upper bound.

8. **Quickstart commands must match `plan.md`.** 001's step 1 still says `/services?q=React` while its
   own `T005` standardizes routing on `/jobs` — a stale command that survived a decision. Do not
   reproduce that class of drift.

---

## §7 — What /spec-add must NEVER do

- **Write or modify anything outside `specs/<NNN>-<SLUG>/`.** `git status --short` after the run must
  show new files under that path and nothing else.
- **Create a migration, model, controller, React component, route, config file, stylesheet, or test.**
  No `php artisan make:*`, no `npm`, no build. Naming a file path inside a task description is the
  correct way to specify code — creating it is not.
- **Flip a checkbox.** Every box `/spec-add` emits is `- [ ]` (decision D1). `tasks.md` *is* emitted;
  its state is always "nothing started".
- **Run git.** See §2.
- **Resurrect `.specify/`.** The directory is deleted from the working tree and intact in git history;
  read the constitution from `git show HEAD:.specify/memory/constitution.md` or the embedded copy at
  `references/constitution.md`, and leave the tree alone.
- **Emit a `[NEEDS CLARIFICATION]` marker.** Neither existing spec contains one. An open fork is
  either asked at Gate 1, or written as a stated default under `## Assumptions`, or parked under
  `## Open Questions` in 002's shape — a `**Resolved in Clarifications (<DATE>)**` paragraph followed
  by `**Remaining — to resolve during /spec-implement (implementation-level):**` and a bullet list.
- **Emit YAML frontmatter** into a spec artifact. Line 1 is the H1. (Frontmatter belongs only in
  `SKILL.md`.)
- **Add a `checklists/` directory.** No `specs/` folder has ever had one. `contracts/` is the only
  subdirectory.

---

## §8 — `source-brief.md`

Emitted **only when the request arrives as a stakeholder document.** 002 has one; 001 does not — 001's
input was a prose brief summarized inline on its `**Input**` line.

Two shapes:

- **User pasted the text** → preserve it verbatim, under a bounding note. Note that 002's own
  `source-brief.md` does *not* actually do this: its blockquote claims "preserved verbatim" but the
  body is a one-paragraph `Key scope from the brief: …` digest. Follow the claim, not that example —
  if you only have a digest, say "digest" rather than "verbatim".
- **Document already lives in the repo** (e.g. `docs/IT-Hunt-Brief.md`) → cite the in-repo path and
  write a digest, not a copy.

002's opening establishes the pattern — a blockquoted provenance note, then the explicit statement
that `spec.md` is authoritative:

```markdown
# Source Brief — Vacancy Page (as provided)

> This is the original stakeholder-provided specification for the Vacancy Page, preserved verbatim
> as the input to `specs/002-vacancy-page/spec.md`. The formalized, Spec-Kit-structured version with
> FR-### identifiers and measurable success criteria lives in `spec.md`.

The authoritative formalized requirements are in `spec.md`; this file is kept for traceability only.
```

When it is emitted, two other files change:

1. `plan.md`'s Documentation tree gains the row
   `├── source-brief.md      # Original stakeholder brief (verbatim)`.
2. `spec.md`'s `**Input**` line points at it, 002-style:
   `**Input**: Stakeholder "IT-Hunt — Vacancy Page Specification" (preserved in \`source-brief.md\`).`

When it is not emitted, `**Input**` summarizes the request inline, 001-style:
`**Input**: IT-Hunt project brief — the best IT-focused recruitment platform in Moldova, better than …`

Never mint an `FR-`/`SC-` id in `source-brief.md`, and never let it contradict `spec.md`. It is
traceability, not requirements.

---

## §9 — The `docs/` escape hatch

`docs/` holds ad-hoc specs that deliberately bypassed `specs/` entirely:

```text
docs/IT-Hunt-Brief.md
docs/design-system/README.md
docs/design-system/components.md
docs/design-system/tokens.md
docs/design-system/theming.md
docs/design-system/motion-accessibility.md
docs/design-system/design-rules.md
docs/design-system/design-rules-decisions.md
docs/design-system/header-footer-spec.md
docs/design-system/footer-selectors-spec.md
```

These are real, load-bearing, and cited from inside `specs/`:

```markdown
- [X] T002 [P] Add the `cta` button variant to `resources/js/components/ui/button.tsx` (gradient, pill,
  hover-lift, states) — per docs/design-system/components.md.
- [ ] T059 [POL] Design-system conformance sweep: motion 150–300ms & reduced-motion, glass only where
  specified, red used only for primary CTAs (docs/design-system).
```

**Small UI work has historically shipped against `docs/`, not `specs/`.** The recent commit history is
`Footer language/currency drop-up selectors per footer-selectors spec`, `Header/footer language &
currency per spec`, `Apply design-rules constitution: solid red CTA, static hovers, custom controls` —
none of which has a `specs/` folder. A footer selector or a hover-state decision does not warrant
`spec.md` + `plan.md` + `research.md` + `data-model.md` + `quickstart.md` + `contracts/` + `tasks.md`.

So:

- If the request constrains or is constrained by a `docs/` file, **cite it** in `plan.md`'s
  Constitution Check or a task, by bare path (`docs/design-system/tokens.md`) — never as a markdown
  link (§6.5).
- If the request looks like more `docs/`-shaped work, **say so at Gate 2** and let the user decide.
- Per **decision D4**, /spec-add **proposes its intended file list and waits for approval** before
  writing anything — including the directory. It never silently chooses the shape of the deliverable,
  and it never silently chooses `specs/` over `docs/`. A UI-only feature legitimately produces a
  `data-model.md` whose sections read "None." and a single non-endpoint rules file under
  `contracts/`; that is honest, and it keeps `plan.md`'s tree truthful (§6.1).
