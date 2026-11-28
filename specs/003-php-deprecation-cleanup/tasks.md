# Tasks: PHP 8.5 Deprecation Cleanup

**Input**: Design documents from `specs/003-php-deprecation-cleanup/`
**Prerequisites**: plan.md, spec.md (+ Clarifications 2026-09-11), research.md, data-model.md, regression.md, contracts/
**Tests**: No automated suite is added (clarification 3) — verification is the quickstart.md walkthrough recorded in regression.md, and the constitution's Quality Gates still apply as the polish phase below.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: parallelizable (different files, no dependency)
- **[Story]**: US1–US3 per spec; FND = foundational; POL = polish/cross-cutting
- Paths: `app/`, `database/migrations/`, `resources/js/`, `routes/`, `config/`, `tests/`

---

## Phase 1: Setup

- [X] T001 [P] Capture the pre-fix baseline: record `php -v`, the resolved `display_errors` and
  `error_reporting` values, and the raw first 20 lines of `curl -s http://127.0.0.1:8000/` as the
  evidence the regression entries cite.
- [X] T002 [P] Inventory every reference to the deprecated SSL certificate-authority PDO constant,
  separating repository-owned occurrences in `config/database.php` from those under `vendor/`
  (FR-210/212).

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ No user story work begins until this phase is complete.**

- [X] T003 [FND] Raise the platform floor in `composer.json` from `php ^8.2` to `php ^8.4` and refresh
  the lock file's platform requirement, so the non-deprecated attribute is legal to reference
  (FR-211, clarification 2).
- [X] T004 [FND] Install the response-body rule in `public/index.php`, as the first statement before
  the framework bootstrap is required, so diagnostics raised during configuration load are already
  covered (FR-200/203).
- [X] T005 [FND] [P] Confirm the rule suppresses display only: `error_reporting` stays at its full
  value, no suppression operator is introduced, and raised deprecations still reach the application
  log (FR-220/221).

**Checkpoint**: Foundation ready — user stories can proceed.

---

## Phase 3: User Story 1 — machine clients receive a parseable body (Priority: P1)

**Goal**: An automated client requests any route and receives a body containing only the declared payload, so it parses on the first attempt.
**Independent Test**: Pipe a JSON route's raw body into a strict parser → it parses with no leading bytes stripped, and the `application-mcp` server completes its connection against `http://127.0.0.1:8000/`.

- [X] T006 [US1] Verify every route class that declares a structured content type returns a body parsing under a strict parser with zero prepended or appended bytes, per contracts/response-output.md (FR-202).
- [ ] T007 [P] [US1] Reconnect the `application-mcp` server against `http://127.0.0.1:8000/` and record the before and after in regression.md finding 6 (SC-202).
- [X] T008 [P] [US1] Verify no response body discloses an absolute server filesystem path, dependency location, or runtime version string (NFR-202, SC-207).

**Checkpoint**: machine clients — including `application-mcp` — consume the application again.

---

## Phase 4: User Story 2 — clean page with every deprecation still on record (Priority: P1)

**Goal**: A developer loads the home page and sees the document begin at `<!doctype html>` with no diagnostic banners, while the deprecations raised during that request remain readable in the log.
**Independent Test**: Fetch `http://127.0.0.1:8000/` → the first bytes of the body are `<!doctype html>`, and the application log for that same request carries every deprecation it raised.

- [X] T009 [US2] Replace the deprecated SSL certificate-authority constant with `Pdo\Mysql::ATTR_SSL_CA` in both the `mysql` and `mariadb` connection definitions in `config/database.php` (FR-210).
- [X] T010 [US2] Verify the SSL certificate-authority environment key still reaches the connection under the new attribute name, so a deployment already setting it observes no change (FR-213, SC-206).
- [X] T011 [P] [US2] Verify `curl -s http://127.0.0.1:8000/` returns a body starting at `<!doctype html>` with none of the four notices recorded in regression.md findings 1 and 2 (FR-201, SC-200/201).
- [ ] T012 [P] [US2] Verify each deprecation raised during that request appears in the application log for it, with message and origin intact (FR-222, SC-203).

**Checkpoint**: the page renders in standards mode and no diagnostic information has been lost.

---

## Phase 5: User Story 3 — every finding is on record (Priority: P2)

**Goal**: A maintainer opens regression.md and finds one entry per diagnosed finding, each with its symptom, location, reproduction, impact, and resolution state.
**Independent Test**: Read regression.md → all seven findings from the 2026-09-11 diagnosis are present with five parts each, and the latent entry states the condition that would make it fire.

- [X] T013 [US3] Verify every finding diagnosed on 2026-09-11 is present in regression.md carrying all five mandatory parts — symptom, location, reproduction, impact, state (FR-230/231).
- [X] T014 [US3] Update each resolved entry's state in regression.md within the same change that resolves it, appending never deleting (FR-233).
- [X] T015 [US3] Add an entry for any further finding surfaced while implementing this feature, including latent ones, stating the condition that would make each fire (FR-232).
- [X] T016 [P] [US3] Verify the log holds one entry per finding and that no entry is missing any of the five parts (SC-208).

**Checkpoint**: every diagnosed finding is on record with its reproduction and its state.

---

## Phase 6: Polish & Cross-Cutting

- [ ] T017 [POL] Verify nothing under `vendor/` was modified: reinstall dependencies from the lock
  file and diff the tree against the distributed contents (FR-212, SC-204).
- [ ] T018 [POL] [P] Verify the application boots and serves a page on the 8.5.x runtime with the
  raised floor in place (SC-205).
- [ ] T019 [POL] [P] Accessibility pass across the public pages: the document starts at
  `<!doctype html>`, standards mode is restored, and no stray markup precedes the element carrying
  the document language (NFR-201, WCAG 2.2 AA).
- [ ] T020 [POL] [P] Performance pass (Lighthouse CI): confirm the removed bytes and restored
  standards mode leave public pages meeting LCP < 2.0s, INP < 200ms, CLS < 0.1, with no response
  buffering introduced (NFR-200).
- [ ] T021 [POL] SEO pass: confirm crawlers receive a standards-mode document from its first byte and
  that the JobPosting and Organization structured data on public pages still validates (NFR-203).
- [ ] T022 [POL] Sweep every route class — an HTML page, a structured payload, and the `/up` health
  route — for a body free of PHP diagnostics (FR-200, SC-200).
- [ ] T023 [POL] Run quickstart.md verification (steps 1–8) end-to-end.

---

## Dependencies & Execution Order

- **Setup (P1) → Foundational (P2)** blocks all stories: the baseline in T001 is the evidence every
  verification task compares against, and T003 must land before T009 can reference the new attribute.
- **P1 stories**: US1, US2 — both depend only on Foundational and are buildable in parallel, since
  US1 verifies the transport rule from T004 and US2 verifies the rename from T009.
- **P2 stories**: US3 (records the outcomes produced by US1 and US2, so its state updates follow them).
- **Polish (P6)**: the a11y, performance, SEO, and vendor-integrity gates validate what the story
  phases delivered; T023 closes the feature.

### Parallel Opportunities
- All `[P]` Setup and Foundational tasks run in parallel.
- After Foundational: the US1 and US2 tracks proceed in parallel; within each, the file change
  precedes its verification tasks, and the `[P]` verifications run concurrently.
- T014 is the one task that cannot be batched — it lands with each resolving change, not at the end.

## Implementation Strategy
1. Setup + Foundational — baseline captured, platform floor raised, response-body rule installed.
2. US1 + US2 (P1) → validate → demo (a clean page and a reconnected machine client).
3. US3 (P2) → the findings log reflects what actually shipped.
4. Polish gates (a11y, performance, SEO, vendor integrity, full-route sweep) enforced throughout.
