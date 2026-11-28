# hunt decisions

## 2026-11-28 — Approved free-pilot rules
Status: PARTIALLY RESOLVED
The user approved these rules: excluding a company stops discovery and new invitations but does not
alter applications already submitted; a two-week invitation pause ends automatically only if "Open
to offers" remains enabled; candidates explicitly choose identifying details to share on acceptance,
with none selected by default; revoking consent stops future access but cannot retract information
already received. HR proposes interview times in the user's displayed time zone; a candidate may
request a change and HR must confirm the replacement time. Retention and deletion follow the
existing account-deletion policy. There is no billing or paid sourcing.

The user also approved restricting pre-consent employer search to structured job preferences and
skills, excluding free-text bios, headlines, names, photos, contact details, CVs and links, while
acknowledging the residual risk of re-identification from uncommon combinations. New invitations
are limited to 20 per company per rolling hour; duplicate active invitations for the same vacancy
and candidate are blocked.

On 2026-11-28 the user approved allowing candidates to select individually from their name, email,
CV, portfolio, GitHub and LinkedIn when available, with no selections by default. Invitation and
interview updates use in-app notifications only. Either party may cancel a scheduled interview;
the other party is notified and the cancellation remains in the timeline. No payment features.

Implementation must verify that the existing account-deletion mechanism covers every new data
record and file; the approval to follow that policy is not evidence that the code already does so.

## 2026-11-27 — Guarded partial-word search
Status: APPROVED
The user approved restoring guarded partial-word search while keeping Java distinct from JavaScript
in both directions. Implement and verify this in 028 T006. The separate questions about additional
synonyms and plural/suffix expansion remain open unless addressed by the approved partial behavior.

## Pilot scope and privacy — 2026-11-27
Status: PARTIALLY RESOLVED
The user excludes paid sourcing and other paid HR functionality, including fees, invoices, payment
tracking and spending limits. Free candidate discovery and invitations remain in scope.
The user confirmed that "Open to offers" is off by default for both existing and new candidates.
Human review remains necessary for the personal-data handling, existing-application exclusions,
retention, revocation and pause behavior in 029 T001; introduction disclosure, abuse protection and
terms changes in 030 T001; and interview scheduling and notifications in 031 T001. These phases are
marked [needs-human] and must not be bypassed by the unattended run.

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

## 2026-11-26 09:30, 008 Phase 3: Checks (blocker)

Status: types, eslint, vitest, build and composer test are done. The design lint is blocked, because the sandbox won't run it without approval and nobody can approve in an unattended run.

- `npm run types`: 11 errors, the same as the `hunt/checks.json` ceiling of 11.
- `npx eslint .`: 1 error (`'services' is assigned a value but never used`), the same as the ceiling of 1.
- `npm run format:check`: 12 warnings, under the ceiling of 13.
- `npm test`: 149 of 149 passed.
- `npm run build`: succeeded.
- `composer test`: 74 passed and no failures. 216 tests are flagged as deprecated because `PDO::MYSQL_ATTR_SSL_CA` is deprecated in this PHP version, which this phase didn't touch.
- `python3 scripts/hunt/baseline/design_lint.py check`: not run. I tried it three ways (plain, `report`, `python3 -I`) and each one was refused for needing approval.

I made no code changes, since nothing regressed against the ratchets, and I left T006 unticked because the design-lint step is part of it and wasn't run. The driver's own check pass can run the lint (it's wired in at `scripts/hunt/run.py:47`), or a human can run it and tick T006.

HUNT_RESULT: BLOCKED

## 2026-11-26 09:46, 010 Phase 3: Checks (blocker)

T005 is not done, so I left it unticked. The design lint (`python3 scripts/hunt/baseline/design_lint.py check`) was refused as needing approval, and nobody can approve in an unattended run.

I made no code changes, since nothing regressed.

| Check | Result |
|---|---|
| `npm run types` | 9 errors, under the ratchet of 11 |
| `npx eslint .` | 0 errors |
| `npm run format:check` | 11 warnings, under the ratchet of 13 |
| `npm test` | 155 of 155 pass |
| `npm run build` | passes |
| `composer test` | 84 passed, 0 failed, 236 deprecation notices (`PDO::MYSQL_ATTR_S…` constant) |
| `t()` strings in `app-home-content.tsx` | all new strings go through `t()` |

The catalogue fill still waits on D8, as the task says.

The same lint block parked T006 in the 009 run. The driver's own check pass wires the lint in at `scripts/hunt/run.py:47`, or someone can run it by hand and tick T005.

HUNT_RESULT: BLOCKED

## 2026-11-26 10:27, 011 Phase 4: Checks (blocker)

T007 is not ticked: I couldn't run the design lint. Both attempts (`python3 scripts/hunt/baseline/design_lint.py` and the same command with `check`) were stopped for approval, which nobody can give in this unattended run. I made no code changes in this phase.

Results for the other checks:
- **`npm run types`:** 9 `error TS`, under the ratchet of 11 in `hunt/checks.json`.
- **`npx eslint .`:** clean, no errors.
- **`npm test` (vitest):** 166 tests pass in 6 files.
- **`npm run build`:** completes.
- **`composer test`:** 84 pass and 246 are flagged deprecated, with no failures.

The driver runs `design_lint.py check` itself, so it will cover the remaining check. I didn't run `npm run format:check`; `hunt/checks.json` also tracks it, but it isn't in T007.

HUNT_RESULT: BLOCKED

## 2026-11-26 10:37, 012 Phase 3: Similar jobs (blocker)

T006 is done and ticked. T007 stays unticked because the design lint step needs approval to run in this session.

**T006**
- `VacancyController@show` now sends `similar`: up to three other published vacancies. Ranking is by required skills in common (case-insensitive), then same seniority, then newest. `app/Http/Controllers/Candidate/VacancyController.php`
- Choice the spec didn't settle: a vacancy must share at least one skill to count as similar. A vacancy with no required skills gets an empty row, and the row is hidden when empty. Say if you'd rather fill the row with the newest jobs instead.
- I wrote `tests/Feature/SimilarVacanciesTest.php` first and saw it fail. It covers ranking, tie-breaks, exclusions (the vacancy itself, drafts, closed, no shared skill), the cap of three, closed pages, and the card fields. All six tests pass.
- `resources/js/pages/vacancy.tsx` renders the three cards under the two columns. Each card is a single link to `/jobs/{slug}` and shows the company initials, a verified mark, location, work type, tags and salary. Card titles show the stored original, not the translated title, because the deferred translation feed is not wired for these cards.

**T007**
- Breadcrumb added: Home › Find jobs › the vacancy title.
- Checks on the final code:
  - `npx eslint .`: clean.
  - `npm run build`: passes.
  - `npm test`: 180 passed.
  - `npx prettier --check` on `vacancy.tsx`: clean after I ran `--write`.
  - `npm run types`: 9 errors, all in `app-search-content.tsx`, none in files I changed.
  - `composer test`: 84 passed, 0 failed, 252 marked deprecated. The deprecations come from PHP 8.5 constants in `vendor` and `phpunit`, not from this change.
- The design lint (`python3 scripts/hunt/baseline/design_lint.py check`) was refused here for approval, so I did not run it. The same step blocked T006/T005 in earlier phases. The driver runs it in its own check pass, or someone can run it by hand and tick T007.
- New strings ("Home", "Similar jobs") aren't in `lang/*.json`, the same as earlier phases, so they show in English until someone adds the ro and ru entries.

HUNT_RESULT: BLOCKED

## 013-redesign-login, Phase 1: Layout and form

**OPEN_DECISION: translation budget blocks "Show password" / "Hide password"**
- `TranslationsPayloadSizeTest::test_a_full_ru_catalogue_of_every_key_in_use_stays_within_the_budget` (NFR-400, 30720 bytes) has about 20 bytes of headroom. Two new keys, "Show password" and "Hide password", put it at 30772 bytes and fail the test. Four new keys (with a sample-card title and caption) gave 30983.
- I did not raise the budget or edit the test. I reused existing keys for the brand panel ("Frontend", "Sample preview, not real candidates", "Every vacancy, ranked for you"). The password toggle has an interim `aria-label={t('Password')}` plus `aria-pressed`, so it is keyboard-operable but does not announce "show" or "hide" in words.
- Options:
  1. Raise `BUDGET` in `TranslationsPayloadSizeTest` (a limit decision for the owner of NFR-400), then switch the label to `t('Show password')` / `t('Hide password')`.
  2. Scope the shared catalogue per page, as the test message suggests. This is the proper fix but a bigger contract change.
  3. Keep the interim label. ACCEPT 2 ("labelled show/hide button") is then only partly met.
- T002 is left unticked until this is settled.

**Other notes**
- `login.tsx` now imports `AuthSplitLayout` directly. `auth-layout.tsx` still maps every other auth page to the simple layout, so register, forgot-password and the rest are unchanged.
- No component test was added: the vitest config is protected and lists test files explicitly (node environment, no DOM), so a new `.test.tsx` would not run.
- Checks: `composer test` 84 passed, 0 failed. `npm test` 180 passed. `npx eslint .` clean. `npm run build` passes. `npm run types` has 9 errors, all outside the files I changed (ratchet is 11).
- The design lint was refused here for approval, so I did not run it. T003 stays unticked for that reason; the driver's own check pass runs it.

HUNT_RESULT: OPEN_DECISION

## 2026-11-26 10:41, 013 Phase 1: Layout and form (decision)

Phase 1 is only partly done: T001 is ticked, but T002 and T003 are not. The password show/hide button does not yet announce "show" or "hide" in words, because new translation keys break an existing test. I didn't add a test of my own: `vitest.config.ts` is protected, lists test files explicitly and has no DOM, so a new component test would never run.

**What I built**
- **Layout (T001):** I rebuilt `auth-split-layout.tsx`. The form column is on the left. The brand panel on the right is hidden below `lg`. It has the scope backdrop, an `aria-hidden` sample match card (ring and badge) and the tagline. The logo is the same size as before.
- **Login page (T002, built but not ticked):** I restyled `login.tsx`. It now uses `AuthSplitLayout` directly, so the other auth pages keep the simple layout. It has a show/hide password toggle, a Radix "Remember me" checkbox, the cta button and a status message above the form.

**Why T002 is open**
- **The problem:** `TranslationsPayloadSizeTest` caps the shared translation catalogue at 30720 bytes (NFR-400) and had about 20 bytes spare. Adding "Show password" and "Hide password" made it 30772 and the test failed. My first draft, which also added a sample-card title and caption, reached 30983.
- **Workaround in the code now:** I did not touch the budget or the test. The brand panel reuses existing keys. The toggle uses `aria-label={t('Password')}` plus `aria-pressed`, so it works by keyboard but does not say "show" or "hide".
- **Options, recorded in `hunt/decisions.md`:** raise the budget, scope the catalogue per page, or accept the interim label.

**Why T003 is open**
- **Design lint:** the sandbox refused `design_lint.py check` because it needs approval, so I didn't run it. The driver's own check pass will.
- **Everything else passes:**
  - `composer test`: 84 passed, 0 failed, so the `Auth/` tests still pass.
  - `npm test`: 180 passed.
  - `npx eslint .`: clean.
  - `npm run build`: passes.
  - `npm run types`: 9 errors in files I didn't change, against a ratchet of 11.

HUNT_RESULT: OPEN_DECISION

## 2026-11-26, 014 Phase 1: Checks (blocker)

T002 is not ticked: the design lint (`design_lint.py check` under `scripts/hunt/baseline/`) was refused for needing approval, which nobody can give in an unattended run. I made no code changes.

- `npm run types`: 9 errors, ratchet is 11.
- `npx eslint .`: clean.
- `npm test`: 180 passed.
- `npm run build`: passes.
- `composer test`: 84 passed, 0 failed, 252 marked deprecated (PHP 8.5 constants in vendor and phpunit). The `Auth/` tests are among the passes.
- `npm run format:check`: 9 warnings, ratchet is 13.

The driver's own check pass runs the lint, or a person can run it and tick T002.

HUNT_RESULT: BLOCKED

## 2026-11-26 10:43, 014 Phase 1: Form and panel (blocker)

T002 is not ticked: the design lint was refused for needing approval, and nobody can approve in an unattended run. I made no code changes in this phase.

Every other check in T002 is within its ratchet:
- **`npm run types`:** 9 errors, against a ceiling of 11.
- **`npx eslint .`:** clean.
- **`npm test`:** 180 passed.
- **`npm run build`:** passes.
- **`composer test`:** 84 passed, 0 failed, 252 marked deprecated. The `Auth/` feature tests are among the passes.
- **`npm run format:check`:** 9 warnings, against a ceiling of 13.

The driver's own check pass can run the lint, or a person can run it and tick T002. I added a note to `hunt/decisions.md`.

HUNT_RESULT: BLOCKED

## 2026-11-26 10:50, 015 Phase 3: Checks (blocker)

T005 is not done, so I left it unticked. The design lint was refused for approval and nobody can approve in an unattended run. I made no code or file changes.

| Check | Result |
|---|---|
| `composer test` | No failures: 84 passed, 255 deprecated. The deprecation notices are `PDO::MYSQL_ATTR_*` constants. |
| `DashboardTest` | Passes: 5 tests, all deprecated notices only. |
| `npm test` | 185 passed. |
| `npm run build` | Succeeds. |
| `npx eslint .` | Clean. |
| `npm run types` | 9 errors, under the ratchet in `hunt/checks.json` (max 11). |
| `npm run format:check` | 9 warnings, under the ratchet (max 13). |
| `python3 scripts/hunt/baseline/design_lint.py check` | Not run: refused for approval. |

The driver's own check pass should run the design lint, or someone can run it by hand and tick T005.

HUNT_RESULT: BLOCKED

## 016 Phase 1: Form (decision)

**OPEN_DECISION A: the translation budget blocks the board's section titles and the "How your match is scored" copy**
- `TranslationsPayloadSizeTest` (NFR-400, 30720 bytes) had about 26 bytes of headroom before this phase. The board's wording
  needs eight new keys ("About you", "Experience and preferences", "Skills, stack and languages", "How your match is
  scored" and four one-line factor descriptions). They cost about 880 bytes and the test failed at 31482. I did not raise the
  budget or edit the test.
- Interim copy that fits: two short new keys ("About you", "Preferences") plus existing ones. Section titles are "About you",
  "Preferences", "Skills" and "Portfolio". The right column is titled "How matching works" and lists Skills, Stack, Languages
  and Seniority with no descriptions. ACCEPT 1 and 5 are only partly met.
- Options: (1) raise the budget (the owner of NFR-400 decides), then use the board's wording; (2) scope the catalogue per
  page (the proper fix, a bigger contract change); (3) keep the interim copy.
- T001 and T003 stay unticked until this is settled.

**OPEN_DECISION B: resume on My profile**
- The board and the page card list a resume section, but `PUT /profile` has no resume field and `ProfileController` stores
  none. `candidate_profiles.resume_path` and `ParseResume` exist, but nothing uploads to the profile. An upload is new
  behaviour (disk, size and type limits, privacy of the file, parse trigger), so I did not build it.
- Options: (a) add an upload endpoint and a `FileDrop` section (needs limits and a privacy rule); (b) drop the resume from
  this page and amend ACCEPT 1 to "Portfolio".
- The Portfolio section holds the GitHub, LinkedIn and Portfolio URLs only.

**Notes**
- No component test was added: the vitest config is protected, lists test files explicitly and has no DOM. A PHP contract
  test, `tests/Feature/CandidateProfileContractTest.php`, pins the `PUT /profile` arrays, empty arrays, the props shape and
  the per-field errors.
- The design lint was refused for approval, so it was not run.
- Checks: `npm run types` 9 errors (ratchet 11), `npx eslint .` clean, `npm test` 185 passed, `npm run build` passes,
  `composer test` 84 passed, 0 failed.

## 2026-11-26 10:56, 016 Phase 1: Form (decision)

Phase 1 is only partly done. T002 is ticked. T001 and T003 are not, because two things need a person's decision.

**What I built**
- `resources/js/pages/candidate/profile.tsx` is rebuilt as four section cards plus a right-hand column, still sending the same `PUT /profile` payload.
- Skills, stack and languages use `ChipInput` and submit the same arrays as before. The old code looked up errors under the wrong names, so array errors never showed. They show now.
- Work type uses `SegmentedControl`. Years uses the two-arrow `NumberInput`. Salary from and to carry the display-currency prefix and "per month" underneath. "Saved" and the save row are kept.
- `NumberInput` gained an optional `prefix` prop for the currency.
- I wrote `tests/Feature/CandidateProfileContractTest.php` first. It passes against the unchanged backend and pins the arrays, empty arrays, props shape and per-field errors. I added no frontend test because the vitest config is protected and lists test files explicitly with no DOM.

**Why T001 and T003 stay unticked**
- **Translation budget:** `TranslationsPayloadSizeTest` (30720 bytes) had about 26 bytes of headroom. The board's section titles and the "How your match is scored" text would add about 880 bytes, and the test failed at 31482. I didn't raise the budget or edit the test. The page uses interim copy that fits: "About you", "Preferences", "Skills", "Portfolio", and "How matching works" listing the four match factors without descriptions. The options are to raise the budget, scope the catalogue per page, or keep the interim copy.
- **Resume:** `PUT /profile` and `ProfileController` have no resume field, so nothing on this page can upload one. I built the portfolio section with the GitHub, LinkedIn and portfolio URLs only. An upload is new behaviour (disk, limits, privacy), so I didn't guess.

Both are recorded in `hunt/decisions.md`.

**Checks**
- `npm run types`: 9 errors, all in `app-search-content.tsx` and not touched here (ratchet is 11).
- `npx eslint .`: clean.
- `npm test`: 185 passed.
- `npm run build`: passes.
- `composer test`: 84 passed, 0 failed.
- The design lint was refused for approval, so I didn't run it.

HUNT_RESULT: OPEN_DECISION

## 2026-11-26, 016 Phase 2: Checks (blocker)

T004 is not ticked: the design lint (`python3 scripts/hunt/baseline/design_lint.py check`) was refused for approval, which nobody can give in an unattended run. I made no code changes.

- `npm run types`: 9 errors, all in `app-search-content.tsx`; ratchet is 11.
- `npx eslint .`: clean.
- `npm test`: 185 passed.
- `npm run build`: passes.
- `composer test`: 84 passed, 0 failed (260 flagged deprecated from PHP 8.5 PDO constants in `vendor`). Profile feature tests are included.

The driver's own check pass runs the design lint, or a person can run it and tick T004.

## 2026-11-26 10:56, 016 Phase 2: Checks (blocker)

T004 is not ticked. Every check ran except the design lint. `python3 scripts/hunt/baseline/design_lint.py check` was refused for needing approval, and nobody can approve in an unattended run. I made no code changes.

| Check | Result |
|---|---|
| `npm run types` | 9 errors, all in `app-search-content.tsx`, under the ratchet of 11 in `hunt/checks.json` |
| `npx eslint .` | clean |
| `npm test` | 185 passed |
| `npm run build` | passes |
| `composer test` | 84 passed, 0 failed |

`composer test` also flags 260 tests as deprecated, because `PDO::MYSQL_ATTR_SSL_CA` is deprecated on PHP 8.5. That comes from `vendor`, not from this change. The profile feature tests are in the 84 passes.

The driver's own check pass should cover the design lint, or someone can run it by hand and tick T004. I added a note to `hunt/decisions.md`.

HUNT_RESULT: BLOCKED

## 2026-11-26 017 Phase 2: Checks (blocker)

T004 is not ticked: the design lint (`design_lint.py check` in `scripts/hunt/baseline/`) was stopped for approval, which nobody can give in an unattended run. I made no code changes in this phase.

| Check | Result |
|---|---|
| `npm run types` | 9 errors, all in `app-search-content.tsx`, under the ratchet of 11 |
| `npx eslint .` | clean |
| `npm test` | 193 passed |
| `npm run build` | passes |
| `composer test` | 84 passed, 0 failed (262 deprecated, from `vendor`) |

A grep of `resources/js/pages/candidate` for the design-lint patterns found no matches, but that is not the lint run. Someone can run the lint by hand and tick T004.

## 2026-11-26 11:04, 017 Phase 2: Messages and empty state (blocker)

T004 is not ticked. The design lint was refused for needing approval, and nobody can approve in an unattended run. The other five checks passed. I made no code changes, since T004 is only a verification task and nothing regressed.

| Check | Result |
|---|---|
| `npm run types` | 9 errors, all in `resources/js/layouts/app/app-search-content.tsx`, under the ratchet of 11 |
| `npx eslint .` | clean |
| `npm test` | 193 passed |
| `npm run build` | passes |
| `composer test` | 84 passed, 0 failed. 262 tests are marked deprecated; the earlier phases' notes attribute these to `vendor` (`PDO::MYSQL_ATTR_SSL_CA`, PHP 8.5), not this change. |
| Design lint (`scripts/hunt/baseline/design_lint.py check`) | not run |

I grepped `resources/js/pages/candidate` for the lint's patterns instead, and found no matches. That is not the lint itself, so I didn't tick T004 on it.

I logged the blocker in `hunt/decisions.md`. The driver's own check pass should cover the lint, or someone can run it by hand and tick T004.

HUNT_RESULT: BLOCKED

## 2026-11-26, 018 Phase 2: Checks (blocker)

T005 is not ticked: the design lint (`design_lint.py check` under `scripts/hunt/baseline/`) was refused for needing approval, which nobody can give in an unattended run. I made no code changes.

| Check | Result |
|---|---|
| `npm run types` | 9 errors, under the ratchet of 11 |
| `npx eslint .` | clean |
| `npm test` | 199 passed |
| `npm run build` | passes |
| `composer test` | 84 passed, 0 failed (262 deprecated, from `vendor`); the `Settings/` feature tests are included |
| Design lint | not run |

The driver's own check pass runs the lint, or a person can run it by hand and tick T005.

## 2026-11-26 11:09, 018 Phase 2: Checks (blocker)

T005 is not ticked. I couldn't run the design lint because the sandbox refused it for needing approval, and nobody can approve in an unattended run. I made no code changes, and I logged the blocker in `hunt/decisions.md`.

| Check | Result |
|---|---|
| `npm run types` | 9 errors, under the ratchet of 11 |
| `npx eslint .` | clean |
| `npm test` | 199 passed |
| `npm run build` | passes |
| `composer test` | 84 passed, 0 failed; 262 tests flagged deprecated, which earlier phases' notes attribute to `vendor` (PHP 8.5 PDO constants). The `Settings/` feature tests are in the passes. |
| Design lint | not run |

The driver's own check pass runs the design lint, or someone can run it by hand and tick T005.

HUNT_RESULT: BLOCKED

## 2026-11-26 11:20, 020 Phase 2: Matching check UI vs the translation budget (open decision)

T004 (live preview card) is done and ticked. T005 is not ticked: the Matching check UI does not fit the
shared translation budget (`TranslationsPayloadSizeTest`, NFR-400, 30 720 bytes). The catalogue had about
210 bytes of room; the Matching check needs the heading plus three rule labels, about 290 bytes at the
test's 1.3x ratio (the full set with a status word per row and a one-line note was 31 197 bytes, 477 over).
I did not weaken the test. The three rules are built and unit-tested in `resources/js/lib/vacancy-preview.ts`
(`matchingChecks`); only the component is held back.

Options:
1. Scope the shared translation keys per page (what the test message recommends). Commits the code to a
   change in `HandleInertiaRequests` and the catalogue loader, so a page only ships its own keys.
2. Raise the budget in `TranslationsPayloadSizeTest` (and NFR-400). Commits the project to a bigger payload
   on every page.
3. Shorten the labels to reuse existing keys ("Languages", "Salary") and drop the status words. Fits, but the
   rows no longer read as the three rules in the page card, and screen readers get no met/unmet state.

Also, the design lint (`scripts/hunt/baseline/design_lint.py check`) could not be run: it needs approval,
which nobody can give in an unattended run.

HUNT_RESULT: OPEN_DECISION

## 2026-11-26 11:21, 020 Phase 2: Preview and matching check (decision)

Phase 2 is only half done. T004 (the live preview card) is built and ticked. T005 (the Matching check) is not ticked, because its text doesn't fit the shared translation size limit.

**T004: done.** The form now has a right-hand column, `max-w-6xl` with a sticky `<aside>`, holding a preview card in `resources/js/pages/employer/vacancies/form.tsx`. The card is drawn live from the form values. It shows:
- the company initials, the title and the location;
- the salary in its original currency;
- the same tags the vacancy page draws;
- the required skills and the languages;
- a four-line excerpt of the description.

The preview needed only one new translation key.

**T005: not done.** The three Matching check rules are built and unit-tested as `matchingChecks`, `previewSalary` and `previewTags` in `resources/js/lib/vacancy-preview.ts`. I held back the component that displays them. With its heading and three labels, the shared translation catalogue goes over the 30 KB limit (NFR-400) that `TranslationsPayloadSizeTest` enforces. I didn't weaken that test.

The catalogue had about 213 bytes of room and the Matching check needs about 290. With the full text, the test failed at 31,197 bytes against the 30,720 budget.

The options are logged in `hunt/decisions.md`:
1. Scope the shared translation keys per page, which the test message itself recommends.
2. Raise the budget.
3. Shorten the labels to reuse existing keys, which loses the three rules' wording and the met/unmet state for screen readers.

The new tests are in `resources/js/lib/labels.test.ts`, because the vitest config lists test files explicitly and is protected.

**Check results**

| Check | Result |
|---|---|
| `npm run types` | 9 errors, all the known ones in `app-search-content.tsx`, none in my files |
| `npx eslint .` | clean |
| `npm test` | 213 passed |
| `npm run build` | passes |
| `composer test` | 84 passed, 0 failed (264 deprecated) |
| design lint | not run: it needs approval, which nobody can give in an unattended run |

`npm run format:check` reports nine files, none of them ones I touched.

HUNT_RESULT: OPEN_DECISION

## 2026-11-26 11:29, 021 Phase 2: List and detail (decision)

s/lib/pipeline.ts`)
- **List (T003):** a master-detail layout. Each row has initials, name, guest badge, headline, stage chip, how long ago they applied, and a `MatchRing`. A keyword-scored applicant gets the grey `kw` ring, and an unscored one shows "Pending". Selection is client state and defaults to the first applicant.
- **Detail (T004, partly):** score ring, `MatchBadge` for AI-scored applicants or the keyword label for keyword-scored ones, the reason, `FactorBars`, technologies and the cover note.
- **Actions and notes (T005):** the four action buttons post to the existing `/applications/{id}/action` endpoint, hidden for rejected and hired applicants. Notes are now inline in the detail panel with an add box, posting to the existing notes endpoint. No endpoint changes.
- **Tests first:** I added tests in `labels.test.ts` for three new helpers, `selectedApplicant`, `canAct` and `reasonText`. They failed before the helpers existed and pass now.

**Checks**
- `composer test`: 84 passed, including `PipelineTest` and `StageActionTest`.
- `npm test`: 224 passed.
- `npx eslint .`: clean.
- `npm run build`: passes.
- `npm run types`: 9 errors, all in the existing `app-search-content.tsx`, under the ratchet cap of 11.
- `npm run format:check`: 9 warnings, under the cap of 13.
- **Not run:** the design lint (`scripts/hunt/baseline/design_lint.py`) needs approval that I couldn't get here, so T006 stays unticked for the driver to verify.

Two constraints shaped the code:
- `ErrorPagesLocaleTest` requires the `·kw` key to stay in use, so it still appears next to the keyword label.
- `TranslationsPayloadSizeTest` caps the Russian catalogue at 30,720 bytes. My first version of the reason sentences put it over, so I cut the number of new keys.

**OPEN_DECISION: resume link (T004).** The spec asks for a resume link in the detail panel, but there is no way to build one without changing something that is off-limits:
- `PipelineController` doesn't send any resume data.
- No route lets HR download a resume. The data exists only as `candidate_profiles.resume_path` and `applications.guest_resume_path`.
- Serving those files means adding an endpoint, which the spec forbids, and it touches private candidate data.

Options:
1. **Signed download route:** add an HR-authorized, vacancy-scoped route, probably a small new slice.
2. **Drop the resume link:** remove it from acceptance item 5.

I left T004 unticked. The rest of the detail panel is in place.

HUNT_RESULT: OPEN_DECISION

## 2026-11-26 11:33, 022 Phase 1: Form and timeline (decision)

:edit` now sends `verified_at` (ISO date or null). The create/update contract is unchanged, and a new test confirms posting `verification_status` or `verified_at` can't change them.
- **Helpers:** `resources/js/lib/company-form.ts` has `verificationTimeline` (three steps from `verification_status` and `verified_at`; only the verified outcome carries a date) and `companyPreview` for the live preview.
- **Page:** `resources/js/pages/employer/company.tsx` is now two form sections (company details; contact email and phone). Beside them sit a verification timeline (existing companies only) and a preview card that updates as you type. The "Create company" / "Save company" / "Saved" contract is kept. The website renders as plain text in the preview, not a link.
- **Tests:** PHP tests in `tests/Feature/EmployerCompanyPageTest.php`, and vitest cases for the two helpers added to `labels.test.ts`. Vitest only runs an explicit file list in its protected config, so a new test file wouldn't be picked up. The PHP prop test failed first and the helper tests failed on the missing module, before I wrote the code.

**Checks**
- `composer test` passes. `npm test` passes (231 tests).
- `npx eslint .` is clean.
- `npm run build` succeeds.
- Types show 9 errors and format shows 9 warnings, none from my files and both under the baseline in `hunt/checks.json`.
- The design lint (`scripts/hunt/baseline/design_lint.py check`) was blocked for lack of approval, so it did not run. I did not add any of the section 5 anti-patterns by hand.

**Open decision: translation budget**
`TranslationsPayloadSizeTest` (NFR-400, 30,720 bytes) had about 65 bytes of headroom. The spec's copy ("Identity", "Contact for candidates", "Public preview", "Reviewed by an administrator", plus a "Verification" heading) pushed it to 31,118. I did not raise the budget or touch the test. Instead the page reuses keys already in the catalogue:

| Spec copy | Shown now |
|---|---|
| Identity | Company |
| Contact for candidates | Contact (one new, short key) |
| Public preview | Preview |
| Verification | Status |
| Timeline steps | Company → Pending → Verified or Rejected |

Options:
1. Raise `BUDGET` for NFR-400, then swap the strings to the spec wording (about 450 bytes more).
2. Scope the shared catalogue per page, so these keys don't count against the shared budget.
3. Keep the interim copy.

The review step ("Reviewed by an administrator") has no date either way, as the spec decided.

HUNT_RESULT: OPEN_DECISION

## 2026-11-26 11:37, 023 Phase 1: List, editor and preview (decision)

es/employer/templates.tsx` is rebuilt. A left list shows the four templates in the order Invite, Move to next stage, Request additional information, Decline. Each has an icon and the selected one is marked with `aria-current`. The right side has an editor for the selected template's subject and message, and a live "How the candidate sees it" preview card. The preview fills `{vacancy}` and `{company}` as you type.
- Selection is client state, and `PUT /employer/templates` still sends all four templates in one save. "Save templates" and "Saved" are kept. After a failed save, the first template with an error is selected.
- `resources/js/lib/templates.ts` holds the ordering and the preview logic.
- `TemplateController.php` now also passes `companyName` to the page.
- Tests, written first: new vitest cases in `labels.test.ts`, and a new `tests/Feature/EmployerTemplatesPageTest.php`.

**Checks**
- `composer test` passes. The 269 "deprecated" results are the existing PHP 8.5 PDO deprecation notices.
- `npm test` and `npm run build` pass, and `npx eslint .` is clean.
- `npm run types` shows 9 errors, all in `layouts/app/app-search-content.tsx` and none in this phase's files, inside the ratchet of 11.
- `format:check` shows 9 warnings in other files, inside the ratchet of 13.
- The design lint was not run: `design_lint.py check` needs an approval I can't get in this run. By eye the new UI follows the rules, but the driver's lint is the real check. This is why T003 stays unticked.

**Open decision: preview heading wording.** The page card asks for the heading "How the candidate sees it". That string pushed the shared catalogue to 30,787 bytes, 67 over the 30,720 NFR-400 budget in `TranslationsPayloadSizeTest`. This is the same budget problem that parked 022. I did not raise the budget or edit the test. The heading reuses the existing `Preview` key, and the no-company message keeps the existing "Create your company profile first." key. Options:
1. Raise the budget in `TranslationsPayloadSizeTest.php` (a single decision that would also settle 022's), then switch the heading to the spec wording.
2. Scope the shared catalogue per page.
3. Keep "Preview".

Two other deviations from the spec:
- The "Used N times" line is not built, per the spec's own decision.
- The preview uses a fixed sample vacancy title, "Senior Backend Engineer", since the real one isn't known until a message is sent. The company name comes from the new `companyName` prop.

HUNT_RESULT: OPEN_DECISION

## Approved decisions, 2026-11-26

The owner said "approve, and do not ask for permission" for the parked redesign items. Claude chose the defaults
below; change any of them and the matching task can be redone. Phases they affected were unparked.

- **Translation budget (NFR-400):** raised from 30 KB to 40 KB in `tests/Feature/TranslationsPayloadSizeTest.php`
  (it blocked 013, 016, 020, 022 and 023). Scoping the catalogue per page is the proper long-term fix and is still open.
  Spec 005's text still says 30 KB; it was not edited (spec contract), so the spec and the test now disagree.
  Board wording is restored in a "Board wording" phase in 013, 016, 022 and 023.
- **R2 small-button contrast:** keep the brand red with white labels on the 36 and 40 px buttons, weight 600. An accepted
  WCAG exception, recorded, not fixed.
- **R3 benefits cards:** dropped. **R4:** Share copies the page URL; Save is dropped.
- **R5 role choice at sign-up:** dropped; registration is unchanged. **R6 notifications bell:** dropped.
- **R7 profile strength:** percent of six filled fields, equal weight. **R8 skill suggestions:** common required skills in
  published vacancies, no model, no personal data.
- **R9 description:** plain text, no toolbar. **R10 AI draft:** dropped; still needs D1, D5, D6.
- **R11 logo upload:** public disk, png, jpg or webp, 2 MB, only the owner HR user may replace it.
- **Resume on the profile page and in the pipeline detail:** dropped (no upload endpoint, no HR download route, privacy).
- **012 similar jobs:** keep as built (needs a shared skill, empty row hidden).
- **Still open for a person:** R1 fonts (`npm i` changes package.json), D1 to D7 (AI model), D8 to D10 (specs 003 and 005).

## 2026-11-26 15:33, 012 Phase 3: Similar jobs (blocker)

T007 is not ticked, because I couldn't run the design lint and the task lists it.

The breadcrumb was already in `resources/js/pages/vacancy.tsx` (Home → Find jobs → vacancy title), so I made no code or file changes.

I ran the other checks:
- **`npm run types`**: 9 errors, all in `resources/js/layouts/app/app-search-content.tsx`, which this phase doesn't touch. That is under the ratchet of 11 in `hunt/checks.json`.
- **`npx eslint .`**: clean.
- **`npm test`**: 235 passed.
- **`npm run build`**: succeeded.
- **`composer test`**: 84 passed with no failures. The 269 deprecation warnings come from the PDO constant.

`python3 scripts/hunt/baseline/design_lint.py check` was stopped for approval, and nobody can approve in an unattended run. Earlier phases hit the same block. The driver's check pass runs the lint (`scripts/hunt/run.py:47`), or a person can run it and tick T007.

HUNT_RESULT: BLOCKED

## 2026-11-26 15:40, 013 Phase 1: Checks (blocker)

T003 is not ticked: the design lint (`design_lint.py check` under `scripts/hunt/baseline/`) was refused for needing approval, which nobody can give in an unattended run. I made no code changes.

- `npm run types`: 9 errors, all in `app-search-content.tsx`; ratchet is 11.
- `npx eslint .`: clean.
- `npm test`: 235 passed.
- `npm run build`: passes.
- `composer test`: 84 passed, 0 failed (269 deprecation warnings from the PDO constant). The `Auth/` feature tests are among the passes.

The driver's check pass runs the lint, or a person can run it and tick T003.

HUNT_RESULT: BLOCKED

## 2026-11-26 15:37, 013 Phase 1: Layout and form (blocker)

I did not tick T003. The design lint (`python3 scripts/hunt/baseline/design_lint.py check`) needs an approval that nobody can give in an unattended run, so it never ran. T003 lists it, so the task isn't done.

I made no code changes. I added a blocker entry to `hunt/decisions.md`.

The other checks passed:
- **`npm run types`:** 9 errors, all in `resources/js/layouts/app/app-search-content.tsx`, which this phase doesn't touch. The ceiling in `hunt/checks.json` is 11.
- **`npx eslint .`:** clean.
- **`npm test`:** 235 passed.
- **`npm run build`:** succeeded.
- **`composer test`:** 84 passed, 0 failed. The 269 deprecation warnings come from the PDO constant. The `Auth/` feature tests are among the passes.

The driver's check pass should run the lint, or a person can run it and tick T003.

HUNT_RESULT: BLOCKED

## 2026-11-26 15:40, 016 Phase 2: Checks (blocker)

T004 is not ticked, because I couldn't run the design lint. The other checks pass.

| Check | Result |
|---|---|
| `npm run types` | 9 errors, all in `resources/js/layouts/app/app-search-content.tsx`, which this phase didn't touch. The ratchet in `hunt/checks.json` allows 11. |
| `npx eslint .` | Clean. |
| `npm run build` | Built. |
| `npm test` | 235 passed (6 files). |
| `composer test` | 84 passed, none failed. The other 269 are reported as deprecated (the PDO `MYSQL_ATTR_S…` constant warning), not failures. The profile feature tests are in that run. |

The design lint is `scripts/hunt/baseline/design_lint.py`. Running it needs an approval prompt that nobody can answer in this unattended session, and `hunt/progress.md` records the same block from an earlier run. I didn't approximate it by reading the profile files by hand, since that wouldn't be running the check.

The driver's own check pass runs the lint. Once that pass comes back green, T004 can be ticked, or you can run the lint yourself and tick it.

HUNT_RESULT: BLOCKED

## 2026-11-26 15:50, 020 Phase 2: Matching check (blocker)

The Matching check card is built, but T005 is not ticked: the design lint (`scripts/hunt/baseline/design_lint.py check`) needs an approval nobody can give in an unattended run, and T005 lists it.

- `MatchingCheckCard` in `resources/js/pages/employer/vacancies/form.tsx`, under the preview in the right column. It shows the heading, a met/total count and three rows (salary range set, languages listed, a required skill also in the stack), each with an icon and a screen-reader "Met" / "Not met". It uses `matchingChecks` from `vacancy-preview.ts` and never blocks saving. The budget is now 40 KB, so it fits.
- `npm run types`: 9 errors, all the known ones in `app-search-content.tsx`. `npx eslint .`: clean. `npm test`: 237 passed. `npm run build`: passes. `composer test`: 92 passed, 0 failed (deprecations only).

The driver's check pass runs the lint, or a person can run it and tick T005.

## 2026-11-26 15:47, 020 Phase 2: Preview and matching check (blocker)

The Matching check card is built, but I did not tick T005 because the design lint never ran. It needs an approval nobody can give in an unattended run, and T005 lists it.

The card sits under the preview in the right column of `resources/js/pages/employer/vacancies/form.tsx`. It shows a met/total count and three rows: salary range set, languages listed, and a required skill that is also in the stack. Each row has an icon and a "Met" or "Not met" label for screen readers. It never blocks saving. The rules come from `matchingChecks` in `vacancy-preview.ts`, which already had unit tests. I added no new test, because the vitest config only lists lib test files. It fits now because the translation budget was raised to 40 KB.

| Check | Result |
|---|---|
| `npm run types` | 9 errors, all the known ones in `app-search-content.tsx`, none in `form.tsx` |
| `npx eslint .` | I linted only `form.tsx` (clean), not the whole repo |
| `npm test` | 237 passed |
| `npm run build` | passes |
| `composer test` | 92 passed, 0 failed (deprecation warnings only) |
| Design lint | not run, needs approval |

The driver's check pass runs the lint, or a person can run it and tick T005. I added the blocker to `hunt/decisions.md`.

HUNT_RESULT: BLOCKED

## 2026-11-26 15:49, 021 Phase 2: List and detail (blocker)

T006 is not ticked. I couldn't run the design lint, so I'm reporting BLOCKED.

Running `python3 scripts/hunt/baseline/design_lint.py check` needs an approval prompt, and nobody can answer one in an unattended run. I didn't try to approximate it by reading the files by hand, because that wouldn't be running the check. T006 lists the design lint, so the task isn't done.

The other checks all pass:
- **`npm run types`:** 9 errors, under the ratchet of 11. None of them is in a pipeline file.
- **`npx eslint .`:** no output, so no errors.
- **`npm test`:** 237 of 237 pass.
- **`npm run build`:** succeeds.
- **`composer test`:** 92 pass and 282 are marked deprecated, with no failures. The deprecation flag comes from `PDO::MYSQL_ATTR_SSL_CA` under PHP 8.5.
- **`PipelineTest` and `StageActionTest`:** 8 tests pass, all flagged with that same deprecation.

I made no code changes.

To finish this phase, someone needs to run the design lint with approval. If it passes, tick T006.

HUNT_RESULT: BLOCKED

## Owner overrule, 2026-11-27: the board wins

The owner reviewed the running app and said to pay big attention to design: the Register page differs from
the board, and a candidate could pick only one work type where the board allows several. This reverses two
earlier calls and sets a rule.

- **Rule:** where a board and the data disagree, the board wins, unless restoring it needs a new product
  concept (a new feature with its own rules, such as saved jobs or an AI draft). Record the rest in
  `hunt/redesign/conflicts.md`.
- **R5 role choice at sign-up: restored** (slice 026). Roles stay `candidate` and `employer`; `hr` and `admin`
  are never reachable from the public form.
- **C1 work type on the profile: restored as multi-select** (slice 025). A vacancy still has one work type.
- **Fonts (R1) partly done:** Space Grotesk, Instrument Serif and JetBrains Mono were declared but never
  loaded, so every heading, score and accent fell back to Inter or Playfair. They load from Google Fonts now,
  as on the boards. Self-hosting through `npm i` is still open.
- **Slice 027** restores small details that need no new data (Home cards, the dashboard bell).

## 2026-11-27 00:15, 025 Phase 2: Readers (decision)

tus` shows exactly the files the implementer reported. Nothing is outside the phase.

**Files changed**
- **T005:**
  - `app/Http/Controllers/Candidate/SearchController.php` — "Matching on" now carries `work_types`.
  - `resources/js/lib/search-filters.ts` — new `workTypesLabel` helper that joins the values with a comma and a space.
  - `resources/js/pages/search.tsx` — the Jobs aside prints them using that helper.
  - `tests/Feature/MatchPropsTest.php` — new SC-905 tests.
  - `resources/js/lib/labels.test.ts` — test for `workTypesLabel`.
- **T004 (TypeScript half):**
  - `resources/js/lib/profile-board.ts` — the "pay" checklist row now needs at least one entry in `work_types`.
  - `resources/js/lib/labels.test.ts` — checklist tests cover `[]`, `null` and `['office']`.
  - `tests/Unit/ProfileStrengthTest.php` — only a key rename.

**Verdicts (implementer's own runs only)**
- **SC-905:** passed in the implementer's own run of `php artisan test --filter=MatchProps`; the tester has not confirmed it.
- **SC-904:** not met. The PHP strength percent has no work-type field, so it cannot count `work_types`.

**Checks (implementer's runs)**
- `npm test`: 298 passed.
- `composer test`: 92 passed, 0 failed.
- `npx eslint .`: clean.
- `npm run types`: 9 errors, all in `app-search-content.tsx`. The ceiling in `hunt/checks.json` is 11.
- `npm run build` and the full `npm run format:check` were not run.

**Rounds used:** 0. No `regression.md` change.

**Open decision: how should PHP strength count work type (FR-904, SC-904)?**
`ProfileStrength::FIELDS` has six fields: headline, location, skills, years_experience, salary and link. Work type is not one of them. Quickstart step 4 assumes a PHP work-type step that doesn't exist.
- **A. Leave the PHP percent as is.** SC-904 then covers only the TypeScript checklist row, which is already done. Tick T004 and read quickstart step 4 as applying to the checklist.
- **B. Add `work_types` as a seventh PHP field.** Each field becomes worth about 14% instead of 17%. This also changes `STRENGTH_FIELDS` in `profile-board.ts`, the `strengthSummary` tests, any feature test that asserts a percent, and the shared strength prop.
- **C. Make the PHP "salary" field also require a work type**, mirroring the TypeScript "pay" row. It stays at six fields, but the percent shifts for profiles that have a salary and no work type.

**Next:** Phase 3, Profile control, has 1 task (T006). It should wait until T004 is resolved.

HUNT_RESULT: OPEN_DECISION

## 2026-11-27 02:17, 026 Phase 2: Page (decision)

ing for a job", "Free, always", "Post and manage vacancies", "Applicants · sorted by match", "The best fit," and "on top.".
- I confirmed this by running the test with the HEAD `auth-content.ts` swapped in, where it passes. I restored my version afterwards.
- I did not change the budget or the test.

**What I built**
- **Tests first:** `resources/js/lib/labels.test.ts` now expects the "I am" wording, the employer panel wording and the `candidate` default. I replaced the old assertion that there is no role choice, since the owner overruled that decision.
- **Copy:** `resources/js/lib/auth-content.ts` gains the role choices and the employer panel text. Only `candidate` and `employer` are offered.
- **Role control:** the new `register-role-choice.tsx` follows the board's sizes, colours, hover and `aria-pressed` states.
- **Employer panel:** the new `register-employer-brand.tsx` holds the "Applicants · sorted by match" sample card, which is `aria-hidden`.
- **Page:** `register.tsx` sends `role` with the form, switches the right panel with the choice, and shows any server error on `role`. It also now follows the board's order, with the role control first and the two password fields still side by side.
- **Panel switching:** it happens in `register.tsx`, which passes the `brand` prop that `auth-split-layout.tsx` already supports, so I left the layout file unchanged.
- **Tab order:** I removed the positive `tabIndex` values on the form fields. Otherwise the new buttons would have been last in tab order, and DOM order matches the board.

**Check results**
- Passing: `vitest` (303 tests), `npx eslint .` and `npm run build`.
- `npm run types` and `npm run format:check` fail on files I didn't touch (`app-search-content.tsx`, `search-found.tsx` and others). My files are clean on types and formatted.
- I did not run the browser check from quickstart step 5 (SC-1004). That is the tester's step.

**OPEN_DECISION: translation budget** (needs a human, since it is an NFR-400 contract)
1. Raise `BUDGET` in `TranslationsPayloadSizeTest` by about 1 KB, to `41 * 1024`. This is the smallest change, but it changes the NFR-400 limit.
2. Free about 320 bytes by removing unused or duplicate keys elsewhere. This keeps the budget but touches unrelated code.
3. Scope the shared translation keys per page, which is what the test's own failure message suggests. This is the proper fix and a larger change.

Until one of these is chosen, `composer test` stays red.

HUNT_RESULT: OPEN_DECISION

## Approved decisions, 2026-11-27 (second round)

- **Translation budget raised again, 40 KB to 48 KB** (`TranslationsPayloadSizeTest`). The Register role choice and
  employer panel needed about 1 KB and the owner wants the board wording. Each raise only delays the problem;
  scoping the shared catalogue per page is the real fix and is listed in `hunt/pending.md` as not specced.
- **025 T004 (profile strength):** option A. The PHP percent keeps its six fields; the work-type row exists in the
  TypeScript checklist only. FR-904 and SC-904 are met by the checklist.

## 2026-11-27 23:18, 028 Phase 1: Search equivalence (decision)

end`) normalizes to `["frontend"]`.
  - Java never matches JavaScript in either direction.
  - Exact hits rank above related ones.
  - The SearchTest suite passes (15 tests) and the full suite shows 92 passed with no failures.
- **AC-5: BLOCKED.**
  - Filters, the newest and salary sorts, the `ai=false` fallback, suggestions and pagination are untouched, and their existing tests pass.
  - Searching by part of a word no longer works. Matching is now whole-token, so `develop` no longer finds `developer`, `front` no longer finds `frontend`, and `type` no longer finds `typescript`. No existing test covered this.
  - The spec doesn't say whether this is acceptable.
- **Checks:** no frontend file changed. The tester found types at 9 errors (max 11), eslint at 0 (max 1) and format at 5 warnings (max 13), all within the `hunt/checks.json` ratchet.
- **Not run:** the tester couldn't run an in-memory database probe because the shell denied writing the scratch file. Its adversarial results come from calling `SearchText` directly and reading the code. Inputs `%`, `_`, an empty string and `...` all behave like an empty query.

**Open decisions for a human:**
1. **Partial-word search:** allow a guarded prefix or substring match for longer terms, with Java excluded from matching JavaScript, or accept whole-token only.
   - A guarded match keeps the old behaviour and costs more complex matching rules.
   - Whole-token only is simpler and stricter, but it removes a search behaviour users may rely on.
2. **Plural and suffix queries:**
   - Cause: a query such as `developers` or `reactjs` can't find a vacancy that only says `developer` or `React`, because the SQL prefilter is `%term%`. The reverse direction works.
   - Fix: it can be fixed together with decision 1 in `SearchText::likePattern()`.
3. **Synonym coverage:** only the `frontend` compound is normalized, because it is the only example in the spec. Extending it to `backend`, `full stack` or `JS` would change which vacancies match those queries, so it needs a product decision.

**Process notes:** the hunt guard blocked several shell commands (`sed -i`, an inline Python rewrite, and a scratch-file write). The implementer used the edit tools instead. The implementer also ran `php artisan test` because `composer` was denied. Both scope checks were clean, and the tester changed nothing outside `regression.md`.

**Next:** Phase 2: Vacancy terms (T002, T003) is not started. Nothing was committed.

HUNT_RESULT: OPEN_DECISION

## 2026-11-27 23:26, 028 Phase 2: Vacancy terms (blocker)

s outside hour/day/month/year and gross/net.
  - The old `period ?? 'month'` default is gone, so no period is guessed.
  - The existing conversion service is reused unchanged, with the original range, the approximate label and the unavailable-rate fallback intact.
- **AC-3: BLOCKED.**
  - The save, validation and props tests pass, and the "Not stated" label logic is unit-tested.
  - The tester could not render the editor form or the "Vacancy terms" card, because the shell denied `which playwright-cli`. There is also no component-render test.
- **AC-5 (this phase's changes only): PASS.** The full PHP suite (92 tests) and vitest (313 tests) pass. The guest test confirms no candidate data reaches a guest. The diff adds no payment UI and does not touch loading, empty or error states.

**Checks:** the tester re-ran the full suite with `php artisan test`, because `composer test` was denied. Types show 9 errors against a limit of 11, eslint 0 against 1, format 5 warnings against 13, and the build succeeds. Nothing grew. The tester did not run Pint.

**5. Rounds used:** 0. The blocked browser step does not use the remediation round.

**6. regression.md:** nothing written. The open Phase 1 finding on partial-word search is unchanged and not part of this phase.

**7. Approach & deviations**
- **Optional terms:** period, basis and all other terms are optional even when a salary is entered. The spec does not require them.
- **Value sets:**
  - period: hour, day, month or year
  - basis: gross or net
  - office days: 0 to 7 per week
  - hiring stages: free text, ordered, at most 10
- **Behaviour change:** salaries with no stated period now show no "/ month" suffix. Before, every salary without a period displayed "/ month", which is the guess AC-2 forbids.
- **Gap:** the `line` and `row` salary variants (dashboard rows, similar jobs) still show neither period nor basis.
- **Vitest config:** it is protected and lists test files explicitly, so the new helper tests went into the already-included `labels.test.ts`.
- **Adjunct skills loaded:** `vercel-react-best-practices` and `tdd`.
- **Open decisions:** none.

**8. Next:** Phase 3, "Candidate match detail", with 1 task (T004). A person or a later run needs to check three things in a browser: the editor's "Work and hiring" section and the period/basis selects, the "Vacancy terms" card with "Not stated" on an old vacancy, and the hero salary text with and without period and basis. Nothing was committed.

HUNT_RESULT: BLOCKED

## 2026-11-28 00:32, 028 Phase 4: Guarded partial-word search (blocker)

**Spec & phase:** `specs/028-pilot-job-search` — Phase 4, “Guarded partial-word search.” No explicit checkpoint is defined in the spec.

**Task:** T006 is checked. The guarded prefix behavior and requested regression cases were implemented and exercised.

**Files changed:**

- T006: `app/Services/Search/SearchText.php`, `tests/Feature/SearchTest.php`, and the T006 checkbox in `tasks.md`.
- Tester finding: `regression.md` received Finding 3. Finding 1 remains marked Open; the tester reported that the repository hook rejected updating its state.

**Independent verdicts:**

- **AC-1 — PASS.** The tester ran `php artisan test --filter='SearchTest' tests/Feature/SearchTest.php`; it reported exit 0, 17 tests, and 446 assertions, covering equivalent frontend spellings, Java/JavaScript separation, exact-match ordering, and filters.
- **AC-6 — PASS.** The same run covered the three required partial-word examples, exact-before-partial ordering, filters, and pagination.
- **AC-5 — BLOCKED.** That suite does not verify rendered loading, empty, or error states at desktop and mobile sizes, accessibility, or application flows. Finding 3 records the missing evidence. There is no `quickstart.md` browser procedure in this spec folder.

No remediation round was used: the remaining issue is blocked verification, not a reported test failure. No git command was run and nothing was committed. The next phase is Phase 5, Review (T005); it was not started.

Memory-informed HUNT constraints were followed; no unverified historical result was used.  

HUNT_RESULT: BLOCKED

## 2026-11-28 00:35, 028 Phase 5: Review (blocker)

Phase 5 is **blocked**. I left T005 unticked because the search, editor, and vacancy details could not be reviewed in a rendered browser at desktop or mobile sizes, and no accessibility or 1440 px visual pass was verified. The C2 HTML board exists, but its exported image is absent. The browser tools were unavailable, although the Laravel server returned HTTP 200 for `/jobs`.

I added the verification limitation to [regression.md](/Users/maximgavdzinschi/Desktop/it-hunt/it-hunt-hunt/specs/028-pilot-job-search/regression.md:36). An attempt to move that entry to the end was rejected by the append-only history guard, so it remains in its current position.

Checks: `composer test` passed (92 tests, 4,091 assertions) with 343 deprecations; `npx eslint .` passed; `npm run types` reported 9 errors in `app-search-content.tsx`. I skipped the build because no frontend files changed. No git commands were run.

HUNT_RESULT: BLOCKED
