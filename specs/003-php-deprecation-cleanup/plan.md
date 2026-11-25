# Implementation Plan: PHP 8.5 Deprecation Cleanup

**Branch**: `003-php-deprecation-cleanup` | **Date**: 2026-09-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-php-deprecation-cleanup/spec.md` (clarified
2026-09-11)

## Summary

This feature makes every HTTP response the application serves contain only its own payload. Today
four PHP deprecation notices about a PDO constant are written into the body ahead of the document, so
browsers fall into quirks mode, crawlers read a malformed page, response bodies leak absolute server
paths, and machine clients fail to parse anything — which is what stops the `application-mcp` server
from connecting. The work has three parts: a repository-held rule that keeps diagnostics out of every
response body and routes them to the log instead (FR-200/203), renaming the deprecated attribute in
the two connection definitions this repository owns while raising the declared PHP floor to match the
documented platform (FR-210/211), and a written regression log carrying every finding diagnosed along
the way (FR-230–233). No route, screen, table, or column changes. Per clarifications: zero diagnostics
in any response body, with the two vendor-raised notices neutralized by the output rule rather than by
patching `vendor/`; the PHP floor rises to 8.4 and the non-deprecated attribute is used directly with
no runtime guard; verification is the quickstart walkthrough recorded in `regression.md`, not a CI
assertion.

## Technical Context

**Language/Version**: PHP 8.4 minimum (Laravel 12), served locally on PHP 8.5.8; TypeScript 5.7 /
React 19 (Inertia 2) — unchanged by this feature.

**Primary Dependencies**: None added and none removed. The only dependency-manifest change is the
declared PHP platform floor, raised from `^8.2` to `^8.4` (FR-211).

**Storage**: PostgreSQL 16 + `pgvector` (prod) / SQLite (dev). No new tables, no altered columns —
`data-model.md` records an empty delta. The MySQL and MariaDB connection definitions are edited as
configuration, not as schema.

**Testing**: No automated suite is added (clarification 3). Verification is the `quickstart.md`
walkthrough, with every finding and its resolution state recorded in `regression.md`. The existing
PHPUnit and Vitest suites MUST continue to pass unchanged.

**Target Platform**: Linux server + queue/scheduler workers; mobile-first responsive web.

**Project Type**: Web application (Laravel monolith + Inertia/React).

**Performance Goals**: Public pages continue to meet LCP < 2.0s, INP < 200ms, CLS < 0.1. This change
removes bytes from every response and restores standards-mode rendering rather than adding work; the
rule itself is a constant-time settings assignment with no response buffering (NFR-200).

**Constraints**: No file under `vendor/` may be edited (FR-212); the error reporting level MUST NOT be
lowered and no suppression operator introduced (FR-221); the existing SSL certificate-authority
environment contract MUST keep working unchanged (FR-213); WCAG 2.2 AA (NFR-201).

**Scale/Scope**: Every route the application serves, with no new screens or surfaces. Three
repository files change — the front controller, the database configuration, and the dependency
manifest — plus the regression log this folder introduces.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How this plan satisfies it | Status |
|-----------|----------------------------|--------|
| I. AI-First Matching | Adds no AI and changes no matching behaviour; it repairs the transport those endpoints answer on, since a polluted body breaks every structured consumer (FR-202). Deterministic fallback paths are untouched. | PASS |
| II. Performance | Removes injected bytes from every response and restores standards-mode layout; the rule is a constant-time assignment with no buffering (NFR-200). | PASS |
| III. Candidate-First & Free | Adds no paywall, account requirement, or step. The injected fragment currently degrades every public page on the Talent search → vacancy → apply path; removing it is pure gain. | PASS |
| IV. Accessibility | Content preceding `<!doctype html>` forces quirks mode and puts stray markup ahead of the element carrying the document language; removal restores the structure assistive technology relies on (NFR-201, WCAG 2.2 AA). | PASS |
| V. Security/Privacy/Trust | Response bodies stop disclosing absolute server filesystem paths and dependency locations to unauthenticated visitors (NFR-202, SC-207). | PASS |
| VI. Radical Simplicity | One rule stated once, applied before configuration loads — no per-route handling, no vendor fork, no compatibility guard (FR-203/212). | PASS |
| VII. SEO & Discoverability | Crawlers receive a standards-mode document from its first byte, so canonical metadata and the JobPosting and Organization structured data parse from a well-formed page (NFR-203). | PASS |

## Project Structure

### Documentation (this feature)

```text
specs/003-php-deprecation-cleanup/
├── plan.md                    # This file
├── research.md                # Phase 0: decisions (rule locus, platform floor, vendor policy, log retention, regression format)
├── data-model.md              # Phase 1: schema delta — none
├── quickstart.md              # Phase 1: run & verify this feature locally
├── regression.md              # Findings log: one entry per diagnosed bug (clarification 3)
├── contracts/                 # Phase 1: API contracts
│   └── response-output.md     #   response body composition, diagnostic routing, connection options
└── tasks.md                   # Phase 2: task breakdown — every checkbox unchecked
```

### Source Code (repository root)

Only three files change, and each carries the whole of one decision.

```text
public/
└── index.php                  # + diagnostics kept out of the response body, applied before the framework bootstraps

config/
└── database.php               # deprecated PDO SSL CA constant → the non-deprecated attribute, in the mysql and mariadb blocks

composer.json                  # require.php platform floor: ^8.2 → ^8.4
```

**Structure Decision**: Keep the monolith untouched and fix the problem where it originates. The
output rule lives in the front controller because FR-203 requires it to hold before any configuration
file is evaluated — the notices are raised during configuration load, which happens inside the
framework bootstrap and therefore before any middleware, service provider, or exception handler could
intercept them. That placement also satisfies FR-212: the two vendor-raised notices are neutralized by
the same rule, so no file under `vendor/` is patched and a dependency reinstall cannot silently undo
the fix. The constant rename in `config/database.php` is a name change only — the environment key
feeding it is untouched, so an existing SSL certificate-authority value keeps working (FR-213).

**Canonical terminology**: The spec/UI actor term is **Talent** (never "Candidate") — it is what this
project's screens, contracts (`auth: talent`), and requirement text use. Persistence names are
unchanged: the table stays `candidate_profiles` and the foreign key stays `candidate_profile_id`. No
table, column, or namespace rename is implied by the terminology — `app/Http/Controllers/Candidate/`
keeps its path; only user-facing and spec language says Talent. This feature renames nothing at all:
its single rename is a PHP constant reference inside `config/database.php`.

## Complexity Tracking

| Decision | Why Needed | Simpler Alternative Rejected Because |
|----------|------------|--------------------------------------|
| Install the display rule in the front controller rather than relying on the host's PHP configuration | FR-203 requires the rule to hold before any configuration file is evaluated, and FR-212 forbids touching `vendor/`; only a repository-held rule covers the vendor-raised notices. | A host-level setting lives outside version control, so the defect returns on any deployment that ships the PHP default — and it cannot be verified from the repository. |
| Raise the declared PHP floor to 8.4 rather than guard the constant at runtime | Clarification 2 — the non-deprecated attribute exists only on PHP 8.4+, and the project already documents its platform as PHP 8.4 (FR-210/211). | A runtime guard leaves a permanently conditional line in a configuration file to support a version the project does not target or test against. |
| A written regression log instead of an automated assertion | Clarification 3 — every finding is recorded with its reproduction and state, including latent ones no assertion would reach (FR-230–233). | An assertion proves only the case it asserts; the latent occurrence in the framework's MySQL schema-state path is unreachable under the current driver and would go unrecorded entirely. |

> No compatibility shim is introduced anywhere. Per Principle VI the floor moves once, in one line of
> the dependency manifest, instead of spreading a version check through configuration that every
> future reader would have to re-evaluate.
