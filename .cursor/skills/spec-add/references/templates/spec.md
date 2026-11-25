<!-- AUTHORING RULES (do not emit into the generated file) -->

**Scope of this template**: `specs/<NNN>-<SLUG>/spec.md`. It is the ONLY artifact in the folder that
defines requirement ids; every other artifact cites them. Write the WHAT and WHY only — no stack,
no file paths, no schema, no endpoints (those belong to `plan.md`, `data-model.md`, `contracts/`).

**File shape**

- Line 1 is the single H1 `# Feature Specification: …`. Line 2 is blank. NO YAML frontmatter, ever.
- No markdown links anywhere in this file. The whole spec folder contains exactly one link, and it
  lives in `plan.md`. Reference siblings as bare or backticked filenames (`source-brief.md`,
  `specs/<PRIOR>-<PRIOR_SLUG>/`) and prior features as bare numbers in prose ("built on 001").
- Hard-wrap prose near 100 columns. Continuation lines of a `-` bullet or a numbered scenario indent
  by exactly two spaces (numbered Given/When/Then items indent their continuations three spaces to
  clear `1. `, matching the canonical files).
- The wrap has exceptions, and they are absolute: the `- Q: … → A: …` clarification bullets are
  EXEMPT and are written one per physical line however long (002's run 122–283 columns — never wrap
  one). Table rows and any line inside a fenced block are exempt too. Wrapping is per-artifact, so do
  not import another template's exemptions: `tasks.md` exempts its task bullets, this file does not
  exempt anything else.
- `<FEATURE_NAME>` is the FULL feature title INCLUDING its audience parenthetical
  ("Vacancy Page (Talent & HR)") and is exactly what the H1 carries — never append `(<AUDIENCE>)` a
  second time. (`<SHORT_NAME>`, the same title with the audience parenthetical stripped, is used only
  by the `research.md`, `data-model.md` and `quickstart.md` H1s, never by this file.)
- Blank line between every block: after the H1, between each bold header line, around every heading,
  list, and `---` rule.
- Typography, no exceptions: em dash `—` for prose and heading separators ("Functional Requirements
  — Talent", "Remaining — to resolve…"); en dash `–` inside numeric and id ranges (`0–100`,
  `40,000–45,000`, `FR-<BLOCK+70>–<BLOCK+74>`); the Unicode arrow `→` for flow, mapping and
  Q/A ("search → view → apply", `2,320→2,300`); `≤ ≥ ≈ ×` where a comparison or formula needs them.
  Do NOT introduce `·` — it belongs to `data-model.md`, where it separates the single-line Match
  Score band enumeration — and do NOT introduce `⚠️` or `🎯 MVP`, which belong to `tasks.md`: `⚠️`
  appears exactly once per `tasks.md`, on the Foundational-phase warning line, while `🎯 MVP` is a
  001-only precedent that 002 does not use, so do not emit it in any artifact.
- Hyphen vs em dash, and the contrast is load-bearing: the User Story heading in THIS file takes a
  spaced ASCII hyphen — `### User Story 1 - <Title> (Priority: P1)` — whereas the corresponding
  `tasks.md` phase heading takes an em dash (`## Phase 3: User Story 1 — <short goal>
  (Priority: P1)`). Within this file only the User Story heading takes the hyphen; every other
  heading separator, including `### Functional Requirements — <Domain>`, takes the em dash.
- Keep the `*(mandatory)*` italic qualifiers on the three headings that carry them, verbatim.
- No `[NEEDS CLARIFICATION]` markers. Unknowns are asked in chat; answers land in `## Clarifications`,
  leftovers land in `## Open Questions` with their assumed default stated.

**Identifiers**

- `<BLOCK>` is `(<NNN> - 1) * 100`, so 003 → 200, 004 → 300. Ids are always 3 digits: `FR-<BLOCK>`,
  `NFR-<BLOCK>`, `SC-<BLOCK>`. `<BLOCK+n>` means plain numeric addition (BLOCK 200, +14 → FR-214).
- Functional requirements: one 10-WIDE band per domain, each band starting on a round ten —
  domain 1 → `FR-<BLOCK>`…, domain 2 → `FR-<BLOCK+10>`…, domain 3 → `FR-<BLOCK+20>`…. Never exceed
  ten ids in a band; open a new domain instead. Never reuse an id, never renumber after first write.
- Non-functional requirements and success criteria number sequentially from `<BLOCK>` with no bands:
  `NFR-<BLOCK>`, `NFR-<BLOCK+1>`, …; `SC-<BLOCK>`, `SC-<BLOCK+1>`, ….
- Do NOT invent ids in the `<BLOCK-100>` (prior feature) space. Cite an inherited requirement as a
  bare trailing parenthetical — `(FR-140)`, `(FR-155/156)`, `(FR-170–174)`, `(clarification 2)` — and
  say which prior spec it comes from in prose if it is not obvious.
- Citation forms, every one of which must render to a real 3-digit id under literal substitution:
  single `(FR-<BLOCK+14>)` → FR-214; pair `(FR-<BLOCK+55>/<BLOCK+56>)` → FR-255/256; multi
  `(FR-<BLOCK+11>/<BLOCK+12>/<BLOCK+15>)`; range with an en dash `(FR-<BLOCK+70>–<BLOCK+74>)` →
  FR-270–274; cross-family `(FR-<BLOCK+43>/NFR-<BLOCK+3>)`; id plus an external standard
  `(NFR-<BLOCK+1>, WCAG 2.2 AA)`; success criterion `(SC-<BLOCK+9>)`. Spell out the second element of
  a pair or range in full arithmetic form — never truncate it to a bare number, never hardcode one
  feature's digits, and never stand a letter or a digit placeholder in for the arithmetic.

**Terminology (settled — do not vary)**

- **Talent** is the actor term for a job seeker, in every heading, scenario, requirement and entity.
  Never write "Candidate" as an actor. **HR** (or **HR/Employer**) is the hiring-side actor;
  **System** is the platform itself. Persistence names such as `candidate_profiles` /
  `candidate_profile_id` are unchanged and appear only in `data-model.md` — never imply a rename here.
- Requirement voice is actor-first RFC-2119: "Talent MUST be able to …", "HR MUST be able to …",
  "System MUST …", "… MUST NOT …", "System MAY …". One requirement per bullet, testable as written.

**Section-by-section**

- Header block: four bold key-value lines, each on its own line separated by blank lines —
  `**Feature Branch**` (backticked `<NNN>-<SLUG>`), `**Created**` (`<DATE>`), `**Status**` (`Draft`
  on creation), `**Input**` (one sentence naming the provenance; backtick `source-brief.md` only if
  that file is actually emitted). Add the fifth bold line `**Relationship to <PRIOR>**` ONLY when the
  feature genuinely refines earlier work: a 3–4 line paragraph saying which surfaces it deepens,
  which spec wins where they overlap, and that shared entities extend rather than duplicate.
- `## Overview`: one paragraph, 6–10 wrapped lines, both actors named in bold on first mention.
- `## Clarifications`: `### Session <DATE>`, then one `- Q: … → A: …` bullet per resolved question.
  BULLET ORDER IS LOAD-BEARING — downstream artifacts cite "clarification 3" by ordinal, so append
  new answers at the end and NEVER reorder, delete, or renumber existing bullets. Each answer is a
  complete decision, not "yes"; carry its consequence ("Support both — guests apply with …").
- `## User Scenarios & Testing *(mandatory)*`: stories are numbered in the order they are written,
  broadly highest priority first, and are NEVER renumbered afterwards. Ordering is broad, not strict:
  a story appended later keeps both its number and its trailing position even when its priority
  outranks the story before it (002's US8 is P2 and sits after two P3 stories). Body order per story:
  prose paragraph (what the actor does, present tense), `**Why this priority**` — mandatory on every
  P1 story, optional from the first P2 onward, and 002 drops it from US5 on — `**Independent Test**`
  (a concrete seeded scenario someone can run alone), `**Acceptance Scenarios**` as a numbered list of
  Given/When/Then with `**Given**`/`**When**`/`**Then**` bolded.
  A `---` rule follows EVERY story, including the last one before `### Edge Cases`.
- `### Edge Cases`: `- **<Label>**: <what must happen>.` bullets — degraded state, empty state,
  boundary collapse, privacy leak, idempotency, missing data fallback.
- `## Requirements *(mandatory)*`: one `### Functional Requirements — <Domain>` per domain, as many
  domains as the feature actually has — 002 has eight, bands `FR-100` … `FR-170` — with no fixed
  count. Domains run Talent-facing → shared → HR-facing → cross-cutting, and the cross-cutting
  auth/security domain is always the last one, so it takes the highest band. Where a requirement needs
  a band table or worked examples, state the shape, not another feature's numbers: 002's Match Score
  bands (90–100 Excellent, 80–89 Strong, 70–79 Good, 55–69 Potential, 40–54 Weak, 0–39 Does Not Meet
  Requirements) and its 25/50 rounding examples are ILLUSTRATIONS of the shape and belong here in the
  rules, never copied into the emitted body of an unrelated feature.
  `### Non-Functional Requirements` puts the category INSIDE the bold label:
  `- **NFR-<BLOCK> (Performance)**:` — categories used: Performance, Accessibility, Privacy,
  Security, AI governance, SEO, Mobile-first, Scalability. Accessibility always states WCAG 2.2 AA.
  `### Key Entities` gets the qualifier `*(extends the <PRIOR> data model)*` only when it does;
  entity names are PascalCase, an inherited one is marked `**Vacancy (extended)**`, and field names
  are backticked `snake_case`.
- `## Success Criteria *(mandatory)*` → `### Measurable Outcomes`: one `SC` per bullet, measurable and
  technology-agnostic (counts, percentages, seconds, step counts, boundary values, "in 100% of
  cases"). No library, framework or endpoint names. Cover every P1 story and every NFR, plus every
  rule that has worked examples or boundary values — so the count is whatever the feature needs and
  there is no closed list (002 has thirteen, `SC-100` … `SC-112`). 002's own worked-example set
  (2,320→2,300; 2,340→2,350; 2,325→2,325; 2,350→2,350; 2,370→2,350; 2,380→2,400) and its band
  boundary list (39/40, 54/55, 69/70, 79/80, 89/90) show the SHAPE of such a criterion — cite this
  feature's own examples and boundaries, never those numbers.
- `## Assumptions`: what the spec takes as given — inherited stack/foundation, configurable defaults,
  anything deferred — pointing at `## Open Questions` where an assumption is a provisional default.
- `## Open Questions`: exactly two bold leads. `**Resolved in Clarifications (<DATE>)**:` is one
  running sentence naming each resolved topic in clarification order. `**Remaining — to resolve
  during planning (implementation-level):**` is a bullet list where EVERY item ends in a trailing
  parenthetical that is either the assumed default ("(spec assumes next-day 10:00 local)",
  "(default: count-only per privacy)") or the nature of the open choice ("(integration choice)",
  "(e.g., Socialite)", "(verified self-consistent; confirm intent)") — a default is not required
  where the question is which provider or library to pick.
- That second lead is an INTENTIONAL divergence from 002, which literally writes "to resolve during
  /spec-implement (implementation-level)": the legacy Spec-Kit skills and `.specify/` are deleted from this
  repo, so naming that command would cite something that no longer exists. Emit the "during planning"
  wording; do not "restore" the `/spec-implement` reference.

<!-- END RULES -->

<!-- TEMPLATE (emit from here; substitute every <TOKEN>) -->
# Feature Specification: <FEATURE_NAME>

**Feature Branch**: `<NNN>-<SLUG>`

**Created**: <DATE>

**Status**: Draft

**Input**: <PROVENANCE — one sentence: stakeholder brief title in quotes, ticket, or conversation,
plus where it is preserved, e.g. (preserved in `source-brief.md`).>

**Relationship to <PRIOR>**: <CONDITIONAL — omit this whole line and its paragraph when the feature
stands alone.> This feature refines and deepens the <SURFACES> defined in
`specs/<PRIOR>-<PRIOR_SLUG>/`. Where they overlap (<OVERLAPPING_AREAS>), this spec is the more
detailed authority for <THIS_SURFACE>; shared entities extend the <PRIOR> data model rather than
duplicating it.

## Overview

<OVERVIEW — one wrapped paragraph. Name the surface and the two sides of it. **Talent** <what they
see and can do, including the one differentiating behaviour>. **HR/Employer** <what they manage,
review, and decide, and which guardrail protects the Talent side>.>

## Clarifications

### Session <DATE>

- Q: <QUESTION_1 asked in chat> → A: <ANSWER_1 — the full decision and its consequence.>
- Q: <QUESTION_2> → A: <ANSWER_2>
- Q: <QUESTION_3> → A: <ANSWER_3>
- <… one bullet per question answered, appended in the order they were answered; each bullet stays on
  one physical line however long; order is cited by ordinal downstream and must never change …>

## User Scenarios & Testing *(mandatory)*

### User Story 1 - <STORY_1_TITLE> (Priority: P1)

<STORY_1_PROSE — 2–4 wrapped lines, present tense, actor-first: a signed-in Talent / HR user does X
and sees Y, with the qualifying condition that makes the behaviour truthful.>

**Why this priority**: <One sentence: why this ships first — core differentiator, or the data every
later story depends on.>

**Independent Test**: <A concrete runnable check with seeded data (e.g., "With a seeded <ACTOR>
record shaped as <THE_SEEDED_SHAPE> and a matching <SUBJECT>, load <THE_SURFACE> and confirm …") that
can be verified without any other story being built.>

**Acceptance Scenarios**:

1. **Given** <precondition>, **When** <action>, **Then** <observable outcome, with the concrete
   value or wording where it matters>.
2. **Given** <the negative or boundary precondition>, **When** <action>, **Then** <the outcome that
   MUST NOT happen>.
3. **Given** <a data-integrity precondition>, **When** <action>, **Then** <what MUST remain true —
   ordering preserved, original value unmutated, nothing invented>.

---

### User Story 2 - <STORY_2_TITLE> (Priority: P1)

<STORY_2_PROSE>

**Why this priority**: <…>

**Independent Test**: <…>

**Acceptance Scenarios**:

1. **Given** <…>, **When** <…>, **Then** <…>.
2. **Given** <…>, **When** <…>, **Then** <…>.

---

<… repeat the identical block — heading, prose, **Why this priority**, **Independent Test**,
**Acceptance Scenarios**, trailing `---` — for User Story 3 … User Story <N>, in descending priority
order (P1 first, then P2, then P3), keeping a `---` after the final story …>

### Edge Cases

- **<Degraded dependency>**: <what the user sees instead — a clear note, never a wrong value>.
- **<Boundary collapse>**: <the clamp or single-value rendering that MUST apply>.
- **<Low confidence / unavailable AI>**: <page still renders; the optional part loads async or is
  omitted with graceful text>.
- **<Missing user data>**: <the platform default that is used as a fallback>.
- **<Privacy side-channel>**: <what MUST NOT be derivable from counts, ordering, or analytics>.
- **<Duplicate or rapid repeated action>**: <idempotent; final state reflects the last action>.

## Requirements *(mandatory)*

### Functional Requirements — <DOMAIN_1>

- **FR-<BLOCK>**: System MUST <behaviour>, <qualifying detail or the inputs it considers>.
- **FR-<BLOCK+1>**: Talent MUST be able to <capability>, <where it is available and the states it
  shows>.
- **FR-<BLOCK+2>**: System MUST <constraint stated positively>; it MUST NOT <the failure mode this
  forbids>.

### Functional Requirements — <DOMAIN_2>

- **FR-<BLOCK+10>**: Talent MUST be able to <capability>, stored on <where the preference lives>.
- **FR-<BLOCK+11>**: System MUST <display or compute rule>, with <the secondary information and the
  disclaimer that MUST accompany it>.
- **FR-<BLOCK+12>**: System MUST <rule with an explicit formula or ordered steps>: (1) <step>;
  (2) <step>; (3) <tie-break>. This MUST be implemented in ONE centralized <capability> service.
- **FR-<BLOCK+13>**: <Settled decision from a clarification, with the decisive phrase bolded>, and
  MUST store <the audit values retained for that decision>.

### Functional Requirements — <DOMAIN_3>

- **FR-<BLOCK+20>**: HR MUST be able to <manage/define capability across the listed categories>.
- **FR-<BLOCK+21>**: System MUST suggest <AI output>; HR MUST review and approve all AI-generated
  <output> before <the gated action>.
- **FR-<BLOCK+22>**: <Scoring or ranking rule with its bands, e.g. a score 0–100 mapped to bands:
  90–100 <Band>, 80–89 <Band>, 70–79 <Band>, 55–69 <Band>, 40–54 <Band>, 0–39 <Band>>. The score
  MUST NOT be treated as a final decision.
- **FR-<BLOCK+23>**: <Automation guardrail> MUST be **off by default** and available only as an
  explicit per-<scope> HR opt-in. AI supports, never finalizes, decisions.

### Functional Requirements — <DOMAIN_4 — auth, security, and other cross-cutting rules last>

- **FR-<BLOCK+30>**: Users MUST be able to <authenticate/act> using <the secure standard>; <secrets
  that> MUST NEVER be stored.
- **FR-<BLOCK+31>**: Access to <sensitive data> MUST be logged and restricted to authorized HR via
  role-based access control.
- **FR-<BLOCK+32>**: Talent MUST be able to delete their data; deletion MUST also remove <derived
  artefacts such as embeddings and AI-generated profile data> (GDPR).

### Non-Functional Requirements

- **NFR-<BLOCK> (Performance)**: <What is server-rendered, what MUST NOT block initial render, what
  is lazy-loaded, cached, paginated or virtualized>. Targets: LCP < 2.5s, INP < 200ms, CLS < 0.1,
  <feature-specific budget>. (<Note where a stricter inherited budget still applies, e.g. public
  pages still meet the stricter <PRIOR> budget of LCP < 2.0s.>)
- **NFR-<BLOCK+1> (Accessibility)**: WCAG 2.2 AA — keyboard-accessible actions, visible focus,
  screen-reader labels, accessible <feature-specific controls>, clear errors, touch-friendly
  controls, reduced-motion, sufficient contrast.
- **NFR-<BLOCK+2> (Privacy)**: <What MUST NOT reveal identity without a permitted action; what is
  logged; what is deletable (GDPR)>.
- **NFR-<BLOCK+3> (AI governance)**: AI <suggests and scores> but MUST NOT make final decisions
  without explicit HR approval; explanations MUST be grounded in real data.

### Key Entities *(extends the <PRIOR> data model)*

- **<InheritedEntity> (extended)**: `<new_field>` (<allowed values>), <further added attributes>.
- **<NewEntity>**: `<field_1>`, `<field_2>`, `<field_3>`; <how it is produced, cached or refreshed,
  and what cites it>.
- **<JoinEntity>**: `<owner_id>`, `<target_id>`, `<created_at>` (drives <the feature it powers>).
- **<AuditEntity>**: `<actor_id>`, `<subject_id>`, `<accessed_at>` (audit).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-<BLOCK>**: <Threshold-shaped outcome — the optional signal appears only when confidence ≥ the
  configured threshold, and never on cases labeled weak in a test set>.
- **SC-<BLOCK+1>**: <Grounding outcome — every generated line traces to real data in 100% of test
  cases (zero invented facts)>.
- **SC-<BLOCK+2>**: <Worked-example outcome — for the documented examples (<a→b; c→d; e→f>) the
  centralized <service> returns the expected value for 100%>.
- **SC-<BLOCK+3>**: <Invariant outcome — <ordering or bound> holds in 100% of cases>.
- **SC-<BLOCK+4>**: <Latency/idempotency outcome — the new state is reflected in ≤ 1s and is
  idempotent under rapid repetition>.
- **SC-<BLOCK+5>**: <Privacy outcome — only a count is revealed; no identity is derivable until a
  permitted action (verified by an access test)>.
- **SC-<BLOCK+6>**: <Gate outcome — the gated action is blocked until HR approves>.
- **SC-<BLOCK+7>**: <Boundary outcome — bands map exactly at all boundary values (39/40, 54/55,
  69/70, 79/80, 89/90)>.
- **SC-<BLOCK+8>**: <Scheduling/wording outcome — the notification is scheduled for <the exact time
  rule> using approved wording>.
- **SC-<BLOCK+9>**: <Performance outcome — the surface meets the NFR-<BLOCK> targets on mobile and
  the optional AI part never blocks initial render>.

## Assumptions

- This feature builds on <PRIOR>'s stack, <inherited subsystems>, and <inherited engine>.
- <Reused capability> reuses the <PRIOR> <layer>; <its threshold or weighting> is configurable.
- <Settled behaviour> uses <the chosen rule> (Clarifications <DATE>); <the original values> are the
  source of truth and <the audit values> are stored.
- <Provisional rule> is applied uniformly across <the cases> (see Open Questions re: intent).
- <Timing default> defaults to <the assumed default> (see Open Questions re: exact rule).
- <Integration> is handled via a provider/library; exact provider TBD (Open Q).

## Open Questions

**Resolved in Clarifications (<DATE>)**: <topic 1 (the decision)>, <topic 2 (the decision)>,
<topic 3 (the decision)>, <… one per clarification bullet, in the same order …>.

**Remaining — to resolve during planning (implementation-level):**

- <Question about an integration choice?> (integration choice)
- <Question about a library or provider?> (e.g. <candidate>)
- <Question about whether a provisional rule is intended?> (self-consistent; confirm intent)
- <Question about a UX or privacy default?> (UX/privacy default: <the assumed default>)
- <Question about an exact timing rule?> (spec assumes <the assumed default>)
- <Question about how much information one side sees?> (spec assumes <the assumed default> per
  privacy)

<!-- END TEMPLATE -->
