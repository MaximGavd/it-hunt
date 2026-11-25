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
