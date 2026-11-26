# hunt decisions

Open items the unattended run cannot settle. The run appends here and skips every phase that depends
on the item. Answer by editing the status and the answer; then re-run.

Source: "Implementation plan: the AI model on IT-Hunt", stage 2.

## D1 Provider for matching and parsing
Status: OPEN
Options: Anthropic, OpenAI, local model through Ollama (config/ai.php lists all three).
Recommendation: Anthropic. Already wired for translation (key, driver binding, privacy rules).
Blocks: AI model tasks 3.1 to 3.6.

## D2 Model per task
Status: OPEN
Options: small fast model, or a stronger one.
Recommendation: claude-haiku-5-5 for scoring and parsing; move a task to claude-sonnet-5-5 only where
the eval set shows a gap. Check current pricing first.
Blocks: cost.

## D3 Embeddings
Status: OPEN
Options: same provider, a separate embedding vendor, or skip vector search for now.
Recommendation: check whether the chosen provider offers embeddings; if not, pick another or defer.
The keyword path already works and is labelled.
Blocks: 3.7.

## D4 Database for vectors
Status: OPEN
Options: Postgres with pgvector, or no vectors. The vector migration is Postgres-only.
Recommendation: confirm production runs Postgres.
Blocks: 3.7.

## D5 What the model sees
Status: OPEN
Options: full resume text, or masked text only.
Recommendation: masked text only (reuse TextMasker). No names, emails, phones or user ids. Log
metadata, never content.
Blocks: all of stage 3.

## D6 Budget and caps
Status: OPEN
Options: none, or a daily cap with a hard stop.
Recommendation: a daily cap in config like the translation budget. At the cap, fall back.
Blocks: 3.3.

## D7 "For you" threshold and wording
Status: OPEN
Options: keep AI_FOR_YOU_CONFIDENCE=0.75 or change it; label scores as AI or keyword.
Recommendation: keep 0.75 until the eval set says otherwise; always show which kind of score it is.
Blocks: 3.8.

## D8 Translation provider key for i18n:fill (spec 005, T021, T038, T043)
Status: OPEN
Options: (a) set TRANSLATION_DRIVER=anthropic and ANTHROPIC_API_KEY in .env, then run
`php artisan i18n:fill --locale=ro,ru` and commit the lang/ diff; (b) translate lang/ro.json,
lang/ru.json and lang/{ro,ru}/*.php by hand or with a tool a person reviews.
Facts: driver is `null` and api_key is empty, so i18n:fill cannot produce any entry. `i18n:check`
currently reports every key missing in ro and ru. Only UI strings and Laravel PHP groups are sent,
no user data. docs/privacy-processors.md already lists the processor (T046).
Recommendation: (a), run by a human who holds the key.
Blocks: spec 005 T021 (Phase 3), T038 (Phase 5), T043 (Phase 6); T048 (Phase 7) depends on them.
Also blocks T044 and T045 (Phase 7), checked 2026-11-26: `lang/ro.json` and `lang/ru.json` are still
`{}`, so axe in ro/ru would only see English fallbacks (SC-407) and the `translations` prop would
measure ~0 KB instead of the real size (SC-408). Regression finding 21 projects ~45-50 KB transmitted
for the real ru catalogue against the 30 KB cap, so the real measurement may then need a second
decision (JSON encoder flag, per-page key scoping, or a tighter key set).

## Redesign items (frame 3, "queued for a human")
- Q10 "For you" tag logic: product behaviour the boards do not define.
- Role choice at sign-up, notification content, profile strength formula, save and share, AI-drafted
  descriptions: behaviour the boards do not define.
- A provider key and the production database: missing access.

## 2026-11-26 01:15, 005 Phase 3: User Story 1 — Interface switches language instantly (Priority: P1)

**Phase 3 (spec 005) is blocked: T021 can't run without a translation provider key, and none is configured.** I didn't dispatch `spec-implementer` or `spec-tester`, because neither could have done the work.

**What T021 needs:** `php artisan i18n:fill --locale=ro,ru` machine-translates the missing strings through the bound provider.

**What's configured:**
- `config('translation.driver')` is `null`.
- `api_key` is empty.
- `i18n:check` currently lists every key as missing in `ro` and `ru`, including the Laravel `validation.php` attribute entries.
- `lang/ro.json` and `lang/ru.json` are empty (3 bytes each).

The null driver reports every translation as unavailable, so the command would write nothing. Writing the translations by hand would mean making up output for a step the spec assigns to a provider, which I didn't do.

**What I changed:**
- I added decision `D8` to `hunt/decisions.md`, status OPEN. It covers T021, T038 and T043, and T048 depends on them.
- It gives two options: (a) set `TRANSLATION_DRIVER=anthropic` and `ANTHROPIC_API_KEY`, then run the fill and commit the `lang/` diff, or (b) translate by hand or with a tool a person reviews. I recommend (a).
- `tasks.md` is unchanged. T021 stays unticked, and T013–T020 were already done.
- I ran no git commands and didn't touch the specs or `lang/`.

**Next:** once someone answers D8 and the `lang/` files are filled, re-run `/spec-implement 005` to verify the phase.

HUNT_RESULT: OPEN_DECISION

## 2026-11-26, 003 Phase 3: User Story 1 — machine clients receive a parseable body (Priority: P1)

**D9 `application-mcp` needs an MCP endpoint the application does not have (spec 003, T007, SC-202).**
Status: OPEN
Facts: the transport half of SC-202 is met. A strict parser reads every structured response with zero
bytes stripped (14 of 14 payloads, recorded in `regression.md`, finding 6 and the Phase 3 verification
section). The connection half cannot be met. `/` is `GET|HEAD` only and no route matches `mcp`. No MCP
server package is installed; `mcp/sdk` appears in `composer.lock` only as an optional `suggest` of the
Anthropic SDK. `application-mcp` points at the Laravel root (`http://127.0.0.1:8000/`), which is not an
MCP endpoint, so a handshake there could never complete. `plan.md` scopes this feature to "No route,
screen, table, or column changes".
Options: (a) amend SC-202 and T007 to the transport clause only, which is met, and tick T007; (b) add a
Streamable-HTTP MCP endpoint under its own spec (new route, package, auth and exposure decisions); (c)
repoint or remove the `application-mcp` entry in `~/.claude.json`, since it targets the wrong URL.
Recommendation: (a) plus (c). (b) is a product decision about exposing the app to agents.
Blocks: spec 003 T007 (Phase 3). Phases 4 to 6 do not depend on it.

## 2026-11-26 01:16, 003 Phase 3: User Story 1 — machine clients receive a parseable body (Priority: P1)

## Completion Report: spec 003, Phase 3 (User Story 1)

**Spec and phase:** `specs/003-php-deprecation-cleanup`, "Phase 3: User Story 1 — machine clients receive a parseable body (Priority: P1)". Checkpoint: "machine clients — including `application-mcp` — consume the application again."

**Tasks:**
- **T007: left unticked.** It is the only open task in the phase.
- **T006 and T008:** already ticked from an earlier pass, untouched.

**Why I didn't dispatch the implementer or tester:** T007 is blocked by a missing precondition, and nothing either agent could do would change that. I re-checked the blocker instead:
- `/` is registered as `GET|HEAD` only, and no route in `routes/` matches `mcp`.
- No MCP server package is installed. The `mcp/sdk` hit in `composer.lock` is only an optional `suggest` entry of the Anthropic SDK.
- `application-mcp` points at the Laravel root, so a handshake there could never complete. `plan.md` says "No route, screen, table, or column changes", so adding an endpoint is out of scope.

**Files changed:** only `hunt/decisions.md`, where I added decision D9. `regression.md` already holds the before and after for finding 6, so I left it alone. No application code changed.

**Verdicts:**
- **SC-202, parse clause: PASS.** 14 of 14 structured payloads parse under a strict parser with zero bytes stripped. This is the evidence in `regression.md`, which I did not re-measure.
- **SC-202, connection clause: BLOCKED.** The application has no MCP endpoint.
- **Not re-checked in this session:**
  - I did not re-run the curl checks. Bash refused the combined route-list and curl command.
  - I did not re-run the `php artisan route:list` check, so the no-MCP-route finding rests on a grep of `routes/` plus the earlier recording.
  - I did not look at the `~/.claude.json` entry; I rely on the earlier recording of its URL.

**Rounds used:** 0, with no remediation round.

**Open decision, D9** (appended to `hunt/decisions.md`, still unanswered):
- (a) Amend SC-202 and T007 to the transport clause only, which is met, and tick T007.
- (b) Build an MCP endpoint under its own spec.
- (c) Repoint or remove the `application-mcp` entry in `~/.claude.json`.
- I recommend (a) plus (c). (b) is a product decision about exposing the app to agents.

**Next:** Phase 4 (User Story 2) has four tasks (T009–T012), and nothing in it depends on D9. Nothing was committed.

HUNT_RESULT: OPEN_DECISION

## 2026-11-26 01:24, 003 Phase 4: User Story 2 — clean page with every deprecation still on record (Priority: P1)

A` are both `int(1008)`. With the env value set, both connections resolve to `{1008: path}`. With it unset, both resolve to `[]`.
- **T011, ticked, no file change:** `curl -s /` returns 200 and the body starts at `<!DOCTYPE html>`, which Blade emits in upper case. It contains no `Deprecated`, `<br />` or `<b>`.
- **T012, left unticked.** A request's log does not hold everything the request raises.
  - The log gained two lines for the request, the vendor `config/database.php` notices at lines 62 and 82.
  - An in-process probe saw six deprecations. The other four are `Using null as an array offset` at `vendor/symfony/http-foundation/ResponseHeaderBag.php:162`, from `setCookie()` with a null domain.
  - Those four fire after the framework installs its error handler. They go to the `null` deprecations channel and never reach the log. This is the same mechanism as existing Finding 11.
  - The implementer measured the count of four in-process. It did not measure the count over HTTP.

### Scope check
`git status` shows only `config/database.php`, `tasks.md` and `regression.md` (plus the driver's own `hunt/` files). That matches the implementer's report. Only the three checkboxes were ticked in `tasks.md`.

### Other results
- **PHPUnit:** `php artisan test` gives 216 deprecated, 74 passed, 0 failed. The earlier "53 deprecated" is not comparable, because the suite grew from 66 to 290 tests. `--display-deprecations` now lists only the two vendor notices. The two notices from `config/database.php` are gone.
- **Regression log:**
  - Finding 1 and Finding 2 are now marked Resolved (2026-11-26).
  - I did not independently re-verify the Finding 2 state change.
  - A Phase 4 verification section was appended, and Finding 19 records the cookie deprecations.

### Open decision
Closing T012 and SC-203 means making request-time deprecations reach the log. That is `config/logging.php` or `LOG_DEPRECATIONS_CHANNEL`, which is outside the three files `plan.md` scopes this feature to. `.env` is untracked.
1. **Route deprecations to a real channel.** Set the `deprecations` channel in `config/logging.php` to `single` or `stack`. This widens the three-file boundary and needs a plan change. It closes Findings 11 and 19 together.
2. **Leave it as is.** Record Findings 11 and 19 as accepted limits and amend T012 or SC-203 to cover only config-load deprecations.

Nothing was committed. Next after this phase is Phase 5 (User Story 3, four tasks, T013–T016).

HUNT_RESULT: OPEN_DECISION

## 2026-11-26 01:56, 005 Phase 6: User Story 4 — Emails arrive in the recipient's language (Priority: P3) (blocker)

Phase 6 is blocked and I didn't dispatch the implementer or the tester, because neither could change this.

**Spec and phase:** `specs/005-automatic-language-translation`, Phase 6: User Story 4 — Emails arrive in the recipient's language (Priority: P3). Checkpoint: "Emails follow recipient language." Only T043 is unticked in this phase. T039–T042 were already ticked from an earlier pass and I left them alone.

**Why T043 can't run:** it means running `php artisan i18n:fill` and committing the filled `lang/` files. I re-checked just now, and the translation provider is still off:
- `php artisan i18n:fill --locale=ro,ru --dry-run` reports "Translation provider unavailable: Machine translation is disabled (TRANSLATION_DRIVER=null)". It shows 481 keys still missing for `ro`.
- `config('translation.driver')` is `null` and the API key is empty (length 0).
- `lang/en.json`, `lang/ro.json` and `lang/ru.json` are still 3 bytes each.
- `i18n:check` reports every key missing in `ro` and `ru`.

I did not read `.env`, so these values come from the resolved config.

Hand-translating 481 keys into Romanian and Russian would skip the review step `research.md` §2 sets for this command. It would also settle the open question in `hunt/decisions.md` D8, which isn't mine to settle. D8 is still OPEN and covers T021, T038 and T043.

**Open decision D8 (unanswered):**
- (a) Set `TRANSLATION_DRIVER=anthropic` and `ANTHROPIC_API_KEY` in `.env`. Then run `php artisan i18n:fill --locale=ro,ru` and commit the `lang/` diff. Only UI strings and Laravel PHP groups are sent, no user data, and `docs/privacy-processors.md` already lists the processor.
- (b) Translate `lang/ro.json`, `lang/ru.json` and `lang/{ro,ru}/*.php` by hand, or with a tool a person reviews.
- I recommend (a), run by someone who holds the key.

**Files changed:** none. `tasks.md` is unchanged, T043 stays unticked, and nothing was committed.

**Verdicts:** no `SC-` verdicts, because the tester wasn't run. The only criterion tied to T043 is FR-411 (the catalogue filled and `i18n:check` green), and it is not met. Rounds used: 0.

**Next:** once someone answers D8 and the `lang/` files are filled, re-run `/spec-implement 005` for T043. After that, Phase 7 (Polish) has 5 tasks, T044–T048, and T048 depends on T021, T038 and T043.

HUNT_RESULT: BLOCKED

## 2026-11-26 01:56, 005 Phase 7: Polish & Cross-Cutting (decision)

I did not dispatch the implementer or the tester, and T044, T045 and T048 are all still unticked. Phase 7 depends on decision D8, which is still open.

**Spec and phase:** `specs/005-automatic-language-translation`, Phase 7: Polish & Cross-Cutting. This run covers T044, T045 and T048.

**Why it can't run:** all three tasks need the real Romanian and Russian catalogues, and those don't exist.
- `lang/ro.json` and `lang/ru.json` are still empty (3 bytes each).
- `php artisan i18n:fill --locale=ro,ru --dry-run` reports "Translation provider unavailable: Machine translation is disabled (TRANSLATION_DRIVER=null)", with 481 keys still missing.
- T021, T038 and T043 never ran, because they need `TRANSLATION_DRIVER=anthropic` and an `ANTHROPIC_API_KEY`.
- **T044 (axe in ro and ru):** it would only see English fallbacks. A pass would not be evidence for SC-407, and I won't tick it on that basis.
- **T045 (Lighthouse and the 30 KB `translations` prop):** the prop would measure close to nothing. Regression finding 21 projects about 45–50 KB transmitted for a real Russian catalogue, against the 30 KB cap in SC-408.
- **T048 (quickstart steps 1–11):** steps 2, 3, 4 and 8 need the filled catalogue and a live driver.

I didn't make up translations by hand or use a pseudo catalogue to get a pass. That would settle D8 myself, and it would weaken the criteria.

**Open decisions:**
- **D8, unanswered:** either (a) set `TRANSLATION_DRIVER=anthropic` and `ANTHROPIC_API_KEY`, run `php artisan i18n:fill --locale=ro,ru`, and commit the `lang/` diff, or (b) translate the files by hand or with a tool a person reviews. I recommend (a), run by whoever holds the key.
- **Possible second decision, once the catalogue is real:** the 30 KB cap may fail. The fix would be a JSON encoder flag, per-page key scoping, or a smaller key set.

**Files changed:**
- I only added a note to D8 in `hunt/decisions.md`. It says D8 also blocks T044 and T045, and records the finding 21 projection.
- `tasks.md` is unchanged and no application code changed.
- I ran no git commands and committed nothing.

**Verdicts:** none. SC-407 and SC-408 were not measured, and the quickstart was not run. No remediation round was used.

**Next:** once D8 is answered and T021, T038 and T043 are done, re-run `/spec-implement 005` for T044, T045 and T048.

HUNT_RESULT: OPEN_DECISION

## Redesign backlog, 2026-11-26 (hunt-add)

Open items the redesign slices wait on. Each is a `[needs-human]` task in its own phase, so only that
phase is parked and the rest of its slice still runs.

- **R1 fonts** (006 T007): `package.json` is protected during a run. Run
  `npm i @fontsource-variable/space-grotesk @fontsource/jetbrains-mono @fontsource/instrument-serif`, then the run wires them.
- **R2 contrast on small buttons** (006 T008): white on `#FB3D46` fails under 18.66 px bold. Options: accept it for the
  36 and 40 px buttons, darken the red for those fills only, or use near-black labels there.
- **R3 benefits cards** (012 T008): add a field (migration and editor input) or drop the section.
- **R4 save and share** (012 T009): decide what they do before they are built.
- **R5 role choice at sign-up** (014 T003): how an employer account gets its role, company and verification.
- **R6 notifications bell** (015 T006): what it lists, read state, where it links.
- **R7 profile strength** (016 T005): formula, fields, weights, where shown; feeds the sidebar card in 008.
- **R8 skill suggestions** (016 T006): source (vacancy statistics or a model) and privacy rules.
- **R9 description format** (020 T006): plain, markdown or sanitised HTML.
- **R10 AI-drafted description** (020 T007): needs D1 (provider), D5 (what the model sees), D6 (budget).
- **R11 logo upload** (022 T004): disk, limits, who may replace it.

See `hunt/redesign/decision-log.md` for the choices the plan made itself and `hunt/redesign/conflicts.md`
for where a board and the data disagree.
