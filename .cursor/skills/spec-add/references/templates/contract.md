<!-- AUTHORING RULES (do not emit into the generated file) -->
- One file per capability slice, at `specs/<NNN>-<SLUG>/contracts/<SLICE>.md`. Instantiate this
  template once per slice; a feature normally has 2–5 slices.
- Slice filename: lowercase, no separators, one word where possible, named after the CAPABILITY, not
  the route prefix — `salary.md`, `wishlist.md`, `filters.md`, `auth.md`, `applicants.md`. Never
  `employer-vacancies.md`, never `api.md`, never `endpoints.md`, never plural-of-a-route-segment.
- Before naming a slice, list every existing `specs/*/contracts/*.md` filename and reject any name
  that reuses OR near-collides with one. Cautionary case: 001 owns `applications.md` and 002 owns
  `applicants.md` — two near-identical names for two different capabilities (the Talent-side apply
  pipeline vs. the HR-side ranked applicant list). That collision already happened; do not add a
  third neighbour to it. If the natural name is taken, rename by capability, not by suffix — never
  `applicants-2.md`, never `applications-new.md`.
- Line 1 is a single H1: `# Contract: <Domain Title>`. Then a blank line. NO YAML frontmatter.
- NO H3 anywhere in the file. H2 is the deepest heading level. NO tables anywhere, ever.
- Endpoint heading: `## <VERB> /path  (auth: <role>) — <gloss> (FR-<BLOCK+14>)`. Two literal
  spaces between the path and the opening parenthesis (002's `auth.md` occasionally uses three —
  two is the norm; normalise to two). Everything after the auth parenthetical is optional; when
  present, an em dash (—) separates the gloss.
- Auth parenthetical, per canonical terminology: `(auth: talent)`, `(auth: hr)`, `(auth: admin/hr)`,
  `(auth)` for any logged-in user, `(public — <what it is>)` for anonymous routes. Never write
  `(auth: candidate)` — "Talent" is the actor term; `candidate_profiles` / `candidate_profile_id`
  remain the persistence names and appear only inside rule text, never as an actor.
- Laravel brace params in paths: `{vacancy}`, `{slug}`, `{application}`, `{provider}`. Never `:id`,
  never `<id>`.
- Body lines use bold labels, one per line, in canonical 002 order when present: `**Body**` /
  `**Query**` first, then `**Response**`, then `**Rules**`, then `**Side effects**`. (001 put
  `**Rules**` before `**Response**`; that ordering is superseded — do not imitate it.) A label may
  carry its own parenthetical cite — `**Rules (FR-<BLOCK+55>/<BLOCK+56>)**`,
  `**Response (FR-<BLOCK+43>)**` — and a variant body may be labelled instead —
  `**Registered body**`, `**Guest body**`.
- Small shapes go inline in backticks on the label line: `**Body**: `{ "role": "talent" | "hr" }``.
  Larger payloads go in a fenced ```json block immediately under the label line. Never both for the
  same payload.
- Status codes live INSIDE the backticked response/rules text — `200 { "saved": true }`,
  `201 { "id": int }`, `409 { "error": "unapproved_ai_filters" }`, `403`, `422`, `429`. Never in a
  table, never as a bare heading, never as a bullet list of codes.
- Repeatable query params take a `[]` suffix: `status[]`, `group[]`, `technologies[]`. Defaults are
  marked inline inside the enum: `sort (match_score[default,desc]|posted_at)`, `sort (score_desc
  default)`. Long query lines wrap near 100 columns and continue on the next line.
- Trailing MUST bullets carry the FR cite and state behaviour the shape alone cannot:
  `- Filtering by `category` MUST reduce the list; sorting defaults to `match_score` desc
  (FR-<BLOCK+24>).`
  Plain trailing prose lines (no bullet) are also correct for a one-line rule.
- NON-ENDPOINT rule sections are where behaviour on a route an EARLIER spec (or a sibling slice)
  owns belongs — never re-document that route. Name the owning route inside the section body
  instead of giving it its own H2. At most ONE such section per slice; in the ground truth each of
  these shapes appears in exactly one slice, so pick the one this capability actually needs and
  emit nothing else from the menu:
  - `## Publish gate` — a precondition on a route owned elsewhere that makes it return `409` with
    an error code and the offending ids (002 `filters.md`).
  - `## Eligibility (applied at scoring time)` — how mandatory vs. optional filters change
    grouping (002 `filters.md`: missing mandatory → `does_not_meet_mandatory`, missing optional →
    no block).
  - `## Security (FR-<BLOCK+70>–<BLOCK+74>)` — transport/authz, RBAC, extra verification, access
    logging, GDPR deletion incl. embeddings and AI-derived fields (002 `auth.md`, the only slice
    that carries one; emit it only in an auth-shaped slice).
  - `## Errors` — one shared line for `422` invalid input and `429` rate-limited, plus the
    server-side AI fallback (001 `search.md` only).
  - `## <Thing> display (embedded in <page> props — no standalone endpoint)` — a computed block
    that ships inside another page's props, with its own server-side rules list (002 `salary.md`:
    a `salary` block whose `display` is converted + rounded for the viewer while `original` is
    never mutated, `display.min ≤ display.max`, and a `"rate_unavailable": true` edge case when no
    fresh rate exists). Those currency, rounding and Match Score specifics are 002 illustrations —
    never emit them into an unrelated feature's slice.
- When the feature adds NO endpoint at all (a UI-only change), emit exactly ONE slice built only
  from non-endpoint `##` rule sections, named after the capability — never invent routes to fill
  the skeleton. That honest single file is what keeps plan.md's documentation tree truthful.
- Two other ways to avoid re-documenting: name the owner in prose — `Existing Fortify flows (from
  <PRIOR>); email verification required.` — or point at the sibling slice from inside a shape:
  `"salary": { "...": "see salary.md" }`. A route note may use a single blockquote line:
  `> Canonical search route. The legacy `/services` route 301-redirects to `/jobs` (see plan.md,
  T005).`
- `<BLOCK>` is `(<NNN> - 1) * 100`, so 003 → 200, 004 → 300. Ids are always 3 digits:
  `FR-<BLOCK>`, `NFR-<BLOCK>`, `SC-<BLOCK>`. `<BLOCK+n>` means plain numeric addition
  (BLOCK 200, +14 → FR-214).
  Every id written into this file MUST fall inside `<BLOCK>`, except a cite that deliberately points
  at an earlier spec's requirement — cite those as the literal 3-digit id they already carry
  (`(FR-140)`, `(FR-155/156)`, `(FR-170–174)`).
- Requirement ids are NEVER defined here; spec.md is the only place ids are introduced. Contracts
  only cite. Cite forms — every element is written out in full, so literal substitution always
  yields a real 3-digit id: `(FR-<BLOCK+14>)`, `(SC-<BLOCK+9>)`, `(NFR-<BLOCK+1>, WCAG 2.2 AA)`,
  `(FR-<BLOCK+55>/<BLOCK+56>)` for a pair, `(FR-<BLOCK+11>/<BLOCK+12>/<BLOCK+15>)` for several,
  `(FR-<BLOCK+70>–<BLOCK+74>)` for a range, `(FR-<BLOCK+43>/NFR-<BLOCK+3>)` across families,
  `(clarification 2)`. Never abbreviate the second element of a pair or range, never write a
  hundreds-digit-plus-suffix form, and never leave a bare digit placeholder in an id.
  Cites are bare trailing parentheticals — no "see", no "ref:", no link.
- Typography: em dash (—) for prose and heading separators, including this file's endpoint
  glosses and any `## <Thing> display (… — no standalone endpoint)` heading. The spaced ASCII
  hyphen belongs to spec.md's story headings (`### User Story 1 - <Title> (Priority: P1)`) and
  never appears as a separator here. En dash (–) in numeric and id ranges
  (`FR-<BLOCK+70>–<BLOCK+74>`, `2–5`); the Unicode arrow → for flow and FK targets
  (`New user → create account`, `→ stores `preferred_currency``). Keep ≤ ≥ ≈ · only where a real
  rule needs them (`display.min ≤ display.max`). Do NOT emit `⚠️` (tasks.md only) or `🎯`
  (001-only precedent; 002 does not use it — do not emit).
- Hard-wrap prose near 100 columns; continuation lines under a list item indent by two spaces.
  EXEMPT, always one physical line however long: every line inside a fenced block, and any bold
  label line whose backticked shape or `**Rules (…)**` cite would break across the wrap.
- Exactly ONE markdown link exists per spec folder — plan.md's link to spec.md. This file has zero
  links; every cross-reference is a bare or backticked filename (`salary.md`, `data-model.md`).
- Keep a slice under ~45 lines with 3–6 H2 sections — real sizes are 002 `wishlist.md` 25 lines /
  4 H2, `salary.md` 28 / 3, `auth.md` 27 / 6, `filters.md` 34 / 4, `applicants.md` 41 / 4. If it
  outgrows that, split by capability into a new slice, not into H3 subsections.
- The TEMPLATE below is a SKELETON for ONE slice, not a union of every shape in the ground truth.
  Emit only the sections this capability needs, delete the rest, and repeat a block as often as
  that capability has routes. Never carry a 002 payload value (currency codes, amounts, scores,
  timestamps, totals) into an unrelated feature — tokenise it.
<!-- END RULES -->

<!-- TEMPLATE (emit from here; substitute every <TOKEN>) -->
# Contract: <Domain Title>

## <VERB> /<path>/{<param>}  (auth: talent) — <short gloss> (FR-<BLOCK+11>)
**Body**: `{ "<field>": "<enum_a>" | "<enum_b>", "<optional_field>"?: <type> }`
**Response**: `200 { "<field>": "<enum_a>" }`
<One-line rule the shape cannot express, ending in a bare cite (FR-<BLOCK+12>).>

<… repeat the endpoint block above per route this capability adds — one H2 each, 3–6 H2 sections
in the finished slice; delete this marker line …>

## <VERB> /<path>  (auth: talent) — <page or capability gloss> (Inertia props)
**Query**: `q`, `sort` (<default_key>[default,desc]|<key_b>|<key_c>), `<enum_param>[]`,
`<other_param>[]`, `page`
```json
{
  "<collection>": [
    { "<id_field>": <int>, "slug": "<slug>", "<label_field>": "…",
      "<nested>": { "<sub_a>": <int>, "<sub_b>": "<enum_b>", "<sub_c>": "<enum_c>" },
      "<sibling_ref>": { "...": "see <SLICE_SIBLING>.md" },
      "<score_field>": <int>, "status": "<state>", "<flag>": false }
  ],
  "meta": { "total": <int>, "sort": "<default_key>" }
}
```
- <Behaviour the payload implies but does not state> MUST <hold>; <default or ordering rule>
  (FR-<BLOCK+14>).
- <Degradation or empty-state rule — what the endpoint returns when the AI/rate/provider is
  unavailable, and that it never blocks> (SC-<BLOCK+9>).

## <VERB> /<path>/{<param>}/<action>  (auth: hr) — <one-click gloss>
**Body**: `{ "<reason_field>": string, "<message_field>"?: string }` (<what the UI does with it>)
**Response**: `200 { "status": "<new_state>", "<scheduled_field>": "<ISO8601>" }`
**Rules (FR-<BLOCK+55>/<BLOCK+56>)**: sets status `<new_state>`; creates `<table>` with `<column>`
= <derived value> in the Talent's local tz; <wording or policy constraint>.
<Conditional behaviour gated on a column> only occurs if `<table>.<flag>=true` (else <fallback>,
FR-<BLOCK+51>).
**Side effects**: queue job computes `<derived_column>` / writes `<log_table>` (FR-<BLOCK+40>).

## <Non-endpoint rule area>
<One to four lines of rule prose naming the route, page or prior spec that OWNS the behaviour, each
rule ending in a bare cite (FR-<BLOCK+43>, SC-<BLOCK+7>).>
<… OPTIONAL section: pick exactly ONE shape from the non-endpoint menu in the rules above and use
its real heading, or delete this whole section when the slice needs no rule area; delete this
marker line either way …>
<!-- END TEMPLATE -->
