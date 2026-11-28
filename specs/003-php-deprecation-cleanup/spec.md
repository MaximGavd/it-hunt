# Feature Specification: PHP 8.5 Deprecation Cleanup

**Feature Branch**: `003-php-deprecation-cleanup`

**Created**: 2026-09-11

**Status**: Draft

**Input**: Conversation request of 2026-09-11 — "fix the deprecated issue on page", raised against
`http://127.0.0.1:8000/` after the `application-mcp` server failed to connect to it.

## Overview

Every HTTP response the application serves currently begins with PHP diagnostic markup rather than
its own payload. Four `Deprecated:` notices about a PDO constant are written into the body ahead of
`<!DOCTYPE html>`, so a browser drops into quirks mode, a crawler reads a malformed document, and any
machine client parsing JSON or an event stream fails outright — which is exactly why the
`application-mcp` server cannot reach the app. **System** MUST stop routing diagnostics into response
bodies and MUST reference the non-deprecated constant in the files this repository owns, while every
deprecation stays readable in the application log. **Developers** get a clean page and an honest log;
**maintainers** get a written regression log carrying every finding diagnosed along the way.

## Clarifications

### Session 2026-09-11

- Q: What counts as "fixed", given that two of the four notices come from vendor code this repository cannot edit? → A: Zero diagnostics in any HTTP response body — correct the constants we own AND guarantee that no PHP diagnostic ever reaches a response body, routing them to the log instead. This is the only option that also neutralizes the two vendor-raised notices and restores the machine clients.
- Q: `Pdo\Mysql::ATTR_SSL_CA` exists only on PHP 8.4+, but `composer.json` declares `php ^8.2` while the constitution documents PHP 8.4 and the runtime is 8.5.8. Which way? → A: Raise the declared floor to `php ^8.4` and use `Pdo\Mysql::ATTR_SSL_CA` directly, matching the documented platform; no runtime compatibility guard is added.
- Q: Should the regression guard be an automated CI assertion, or is manual quickstart verification enough? → A: Neither — maintain a written regression log (`regression.md`) that documents every finding and bug diagnosed, each with its reproduction and resolution state, including findings no automated assertion would reach.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Machine client receives a parseable response body (Priority: P1)

An automated client — the `application-mcp` server, a JSON consumer, or an event-stream reader —
requests a route and receives a body containing only the declared payload, with no diagnostic markup
prepended, so the response parses under a strict parser on the first attempt.

**Why this priority**: This is the reported breakage. A polluted body is invisible in a browser but
fatal to every machine consumer, and it is what blocks the tool the request named.

**Independent Test**: With the app served locally, request a JSON route and pipe the raw body to a
strict JSON parser; confirm it parses with no leading bytes stripped, and that the `application-mcp`
server completes its connection handshake against `http://127.0.0.1:8000/`.

**Acceptance Scenarios**:

1. **Given** the app is serving locally, **When** a client requests a route that declares a JSON
   content type, **Then** the body parses as JSON under a strict parser with zero prepended or
   appended bytes.
2. **Given** a PHP deprecation is raised while the request is handled, **When** the response is
   returned, **Then** the diagnostic MUST NOT appear anywhere in the body.
3. **Given** the response is inspected, **When** its bytes are read, **Then** no absolute server
   filesystem path appears in the body.

---

### User Story 2 - Clean page, with every deprecation still on record (Priority: P1)

A developer loads `http://127.0.0.1:8000/` and sees the document begin at `<!doctype html>` with no
`Deprecated:` banners above it, while the deprecations that were raised during the request remain
readable in the application log — the display is suppressed, the information is not.

**Why this priority**: Suppressing output without preserving the diagnostic would trade one defect
for a worse one, so the two halves must ship together.

**Independent Test**: With the app served locally, fetch the page and confirm its first bytes are
`<!doctype html>`; then read the application log for that same request and confirm any deprecation
raised during it is recorded there.

**Acceptance Scenarios**:

1. **Given** the app is serving locally, **When** the home page is fetched, **Then** none of the four
   `Deprecated:` notices observed on 2026-09-11 appear, and the first bytes of the body are
   `<!doctype html>`.
2. **Given** a deprecation is raised during a request, **When** the developer reads the application
   log for that request, **Then** the deprecation is present with its message and origin.
3. **Given** the fix is applied, **When** the reporting level is inspected, **Then** it MUST NOT have
   been lowered and no error-suppression operator MUST have been introduced.

---

### User Story 3 - Every finding is on record (Priority: P2)

A maintainer opens the regression log and finds one entry per finding diagnosed during this work —
including findings that are latent today — each stating what was observed, where, how to reproduce
it, what it costs, and whether it is resolved.

**Independent Test**: Open the regression log and confirm every finding from the 2026-09-11 diagnosis
is present, that each carries all five parts, and that the latent occurrence unreachable under the
current database driver is recorded with the condition that would make it fire.

**Acceptance Scenarios**:

1. **Given** the regression log, **When** it is read, **Then** it carries one entry per diagnosed
   finding, each with symptom, location, reproduction, impact, and resolution state.
2. **Given** a finding is resolved, **When** the resolving change lands, **Then** that entry's state
   is updated in the same change and the entry MUST NOT be deleted.
3. **Given** a finding is latent rather than active, **When** it is recorded, **Then** the entry
   states the condition under which it would fire.

---

### Edge Cases

- **A real runtime error occurs**: the error page or error payload is the ENTIRE body; it is never a
  fragment prepended to another document.
- **Debug mode is on**: the framework's own exception page still renders in full — it is a complete
  document, not a diagnostic fragment, and is unaffected by this rule.
- **Configuration is cached**: caching hides the defect rather than fixing it, so verification MUST be
  performed against freshly evaluated configuration.
- **A non-MySQL driver is active**: the MySQL and MariaDB connection blocks are still evaluated at
  configuration load, so the deprecated constant is reached even when the driver is never connected.
- **A deployment sets its own display policy**: the guarantee MUST hold from the repository alone and
  MUST NOT depend on a host's PHP configuration.
- **An existing SSL CA value is configured**: the environment key keeps working unchanged; the
  attribute is renamed, never the contract that feeds it.

## Requirements *(mandatory)*

### Functional Requirements — Response Output Hygiene

- **FR-200**: System MUST NOT emit any PHP diagnostic — deprecation, notice, warning, or error — into
  the body of an HTTP response, on any route, in any environment.
- **FR-201**: System MUST serve every HTML response such that the first bytes of the body are the
  document's own opening bytes, with no markup preceding `<!doctype html>`.
- **FR-202**: System MUST serve every response that declares a structured content type as a payload
  that parses under a strict parser for that type, with no prepended or appended non-payload bytes.
- **FR-203**: System MUST establish the rule before any configuration file is evaluated, so that a
  diagnostic raised during application bootstrap is covered by it; a rule applied only once routing
  has begun MUST NOT be considered sufficient.

### Functional Requirements — Deprecated Constant & Platform Floor

- **FR-210**: System MUST reference the MySQL SSL certificate-authority PDO attribute by its
  non-deprecated name in every file this repository owns, for both the MySQL and the MariaDB
  connection definitions.
- **FR-211**: The declared minimum PHP version MUST be raised to 8.4, matching the platform the
  project documents and the runtime it is served on (clarification 2); no runtime compatibility
  guard MUST be introduced to support a lower version.
- **FR-212**: Files distributed under `vendor/` MUST NOT be edited, patched, or forked; a diagnostic
  raised by vendor code MUST be neutralized by the output rule alone.
- **FR-213**: System MUST preserve the existing configuration contract for the SSL certificate
  authority: an environment value already set for it MUST continue to reach the database connection
  with the same effect, since only the attribute's name changes.

### Functional Requirements — Diagnostic Visibility

- **FR-220**: System MUST record every raised deprecation to the application log; removing it from
  the response body MUST NOT reduce what is reported.
- **FR-221**: System MUST NOT lower the error reporting level and MUST NOT introduce an
  error-suppression operator to achieve a clean response.
- **FR-222**: A developer MUST be able to read the deprecations raised by a given request from the
  application log during the same local session, without changing configuration to do so.

### Functional Requirements — Regression Log

- **FR-230**: System MUST maintain a written regression log carrying one entry per finding diagnosed
  during this work (clarification 3).
- **FR-231**: Each regression entry MUST state five things: the observed symptom, the exact location,
  the command that reproduces it, the impact it causes, and its resolution state.
- **FR-232**: A finding MUST be recorded even when it is latent under the current configuration, and
  the entry MUST state the condition that would make it fire.
- **FR-233**: A regression entry's resolution state MUST be updated in the same change that resolves
  it, and an entry MUST NOT be deleted once written.

### Non-Functional Requirements

- **NFR-200 (Performance)**: The rule MUST cost no more than a constant-time settings assignment per
  request and MUST NOT introduce response buffering. Public pages continue to meet the platform
  budget of LCP < 2.0s, INP < 200ms, CLS < 0.1; removing the injected fragment removes bytes and
  restores standards-mode layout rather than adding cost.
- **NFR-201 (Accessibility)**: WCAG 2.2 AA — content preceding `<!doctype html>` forces the browser
  into quirks mode and places stray markup ahead of the element carrying the document language.
  Removing it restores the document structure assistive technology relies on.
- **NFR-202 (Security)**: A response body MUST NOT disclose absolute server filesystem paths,
  dependency locations, or runtime version details to an unauthenticated visitor.
- **NFR-203 (SEO)**: Crawlers MUST receive a standards-mode document from its first byte, so that
  canonical metadata and the JobPosting and Organization structured data on public pages are parsed
  from a well-formed document.

### Key Entities

- **None**: this feature introduces no entity and changes no stored field. What it touches is
  configuration and runtime settings rather than persisted data; `data-model.md` records the empty
  delta so the artifact tree stays truthful.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-200**: Across a sample covering every route class the app serves — an HTML page, a structured
  payload, and the health route — 100% of response bodies begin with the first byte of their own
  payload and contain zero PHP diagnostics.
- **SC-201**: The four `Deprecated:` notices observed on `http://127.0.0.1:8000/` on 2026-09-11 are
  absent from the response, and the body's first bytes are `<!doctype html>`.
- **SC-202**: A response declaring a structured content type parses under a strict parser in 100% of
  attempts, and the `application-mcp` server completes its connection against the app.
- **SC-203**: For a request that raises a deprecation, the deprecation appears in the application log
  in 100% of cases — zero net loss of diagnostic information relative to the current behaviour.
- **SC-204**: A dependency reinstall from the lock file produces a `vendor/` tree with zero
  differences against the distributed contents, proving nothing was patched by hand.
- **SC-205**: The declared minimum PHP version is 8.4, and the application boots and serves a page on
  the 8.5.x runtime it is developed against.
- **SC-206**: With the SSL certificate-authority environment value set, the database connection
  receives the same attribute it received before the rename, in 100% of cases.
- **SC-207**: Zero response bodies disclose an absolute server filesystem path.
- **SC-208**: The regression log carries one entry per diagnosed finding — seven at authoring time —
  and zero entries lack any of the five mandatory parts.

## Assumptions

- This feature stands alone. It changes no feature surface defined by 001 or 002, introduces no route
  or screen, and touches no table — it repairs the transport every existing surface already answers on.
- The documented platform is PHP 8.4 and the local runtime is PHP 8.5.8, so 8.4 is the floor
  (clarification 2) and the 8.5 deprecation is the behaviour being answered.
- The MySQL and MariaDB connection definitions are evaluated whenever configuration loads, regardless
  of which driver is active, so the deprecated constant is reached under the local SQLite setup too.
- The framework merges its own base configuration alongside the application's, which is why two of
  the four observed notices name a path under `vendor/`.
- Where exactly the output rule is installed is an implementation choice constrained by FR-203 rather
  than a fixed file (see Open Questions).
- Manual verification per `quickstart.md`, recorded in `regression.md`, is the agreed verification
  method for this feature (clarification 3); no automated assertion is added.

## Open Questions

**Resolved in Clarifications (2026-09-11)**: what counts as fixed (zero diagnostics in any response
body, vendor notices neutralized by the output rule rather than by patching), the platform floor
(raise to PHP 8.4 and use the non-deprecated attribute directly, no runtime guard), and the form of
the regression guard (a written regression log documenting every finding, not a CI assertion).

**Remaining — to resolve during planning (implementation-level):**

- Which artifact installs the display rule so it holds before configuration is evaluated — the front
  controller, or a repository-held PHP settings file? (integration choice)
- Should the framework's own exception page continue to render in full when debug mode is on?
  (spec assumes yes — it is a complete document, not a prepended fragment)
- Does the deployment target already disable diagnostic display at the host level? (spec assumes it
  does not; the guarantee must hold from the repository alone)
- Should the regression log be backfilled with findings that predate this feature? (spec assumes no —
  entries begin with the 2026-09-11 diagnosis)
