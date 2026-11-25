# Phase 0 Research: PHP 8.5 Deprecation Cleanup

Decisions and rationale for the php 8.5 deprecation cleanup — a repository-wide transport fix that
stands alone rather than extending 001 or 002 — following the 2026-09-11 clarifications.

## 1. Where the output rule is installed — it must precede configuration load

**Decision**: Keep diagnostics out of the response body by setting the display policy in the front
controller `public/index.php`, before the framework bootstrap is required (FR-200/203). Rule:
1. The request enters `public/index.php` → the display policy is set as the first statement.
2. The framework bootstraps and evaluates `config/database.php` → any diagnostic raised there is
   already covered.
3. A later diagnostic, raised during routing or rendering → covered by the same policy, because it
   was set once for the process.

The placement is forced by *when* the notices fire. Laravel merges its own base configuration
alongside the application's during bootstrap, so the four observed notices are raised while
configuration loads — before any middleware, service provider, or exception handler exists to
intercept them. A rule installed at any later point would leave exactly the four notices that started
this work uncovered.

**Open (plan/impl)**: whether the policy is stated in `public/index.php` itself or in a
repository-held PHP settings file the front controller honours. Deferred — either satisfies FR-203 so
long as it is version-controlled and applied before the bootstrap; it must not be a host-level
setting.

**Rejected**: a middleware or an exception-handler hook (runs long after configuration load, so it
never sees the notices this feature exists to remove); `ob_start()` with a filter on the buffer
(introduces response buffering, which NFR-200 forbids, and still lets a fatal flush a partial body).

## 2. The deprecated attribute and the platform floor

**Decision**: Reference the non-deprecated `Pdo\Mysql::ATTR_SSL_CA` attribute directly in both the
`mysql` and `mariadb` connection definitions in `config/database.php`, and raise `require.php` in
`composer.json` from `^8.2` to `^8.4` to make that legal (FR-210/211, clarification 2). The
`Pdo\Mysql` class ships with PHP 8.4, the project already documents its platform as PHP 8.4, and the
local runtime is 8.5.8 — so the floor is being corrected to what the project actually targets rather
than being raised beyond it. The environment key that feeds the attribute is untouched, so a
deployment that already sets an SSL certificate-authority path keeps working with no change on its
side (FR-213).

**Rejected**: a `class_exists()` guard selecting the constant at runtime (keeps a permanently
conditional line in configuration to support PHP 8.2 and 8.3, versions the project neither documents
nor tests against, and clarification 2 chose against it); writing the attribute's integer value
directly (removes the deprecation warning while destroying the only thing that made the line
readable, and silently breaks if the value is ever reassigned).

## 3. Vendor-raised diagnostics — neutralize, never patch

**Decision**: Treat the two notices originating in `vendor/laravel/framework/config/database.php` as
out of scope for editing and in scope for the output rule (FR-212). They are raised because the
framework's base configuration is merged alongside the application's, so the app cannot avoid
evaluating them; but nothing under `vendor/` is repository-owned, and the guarantee in FR-200 holds
for them without any change to that tree. Correctness is verifiable rather than asserted: a
dependency reinstall from the lock file must produce a `vendor/` tree identical to the distributed
contents (SC-204).

**Rejected**: hand-editing the framework file (erased by the next `composer install`, and the defect
returns silently on every other machine); a composer patch plugin (adds a dependency and a patch file
to maintain against every upstream release, for a diagnostic the output rule already covers); pinning
or upgrading `laravel/framework` to chase a release that avoids the constant (the upgrade is a
separate decision with its own risk, and it would not cover the next deprecation this runtime raises).

## 4. Keeping the diagnostics visible

**Decision**: Suppress the *display* of diagnostics in the response only, leaving the reporting level
untouched so every deprecation is still raised and recorded in the application log (FR-220/221/222).
This is the half of the fix that makes the other half safe: a clean page bought by lowering
`error_reporting` or by an error-suppression operator would hide the next deprecation instead of
surfacing it, and the seventh finding in `regression.md` — the latent occurrence in the framework's
MySQL schema-state path — is exactly the kind of thing that only ever appears as a log line.
Verification is a paired check: the response carries no diagnostic, and the same request's
deprecations are readable in the log (SC-203).

**Rejected**: lowering `error_reporting` to exclude the deprecation level (trades a visible defect for
an invisible one and violates FR-221); silencing the specific constant at its call site (impossible
for the vendor occurrences, and it would suppress a real signal on every future PHP release).

## 5. The regression log format

**Decision**: Record findings in `regression.md` inside this spec folder, one `## Finding <n>` section
per finding, each carrying five mandatory parts — symptom, location, reproduction, impact, and state
(FR-230/231, clarification 3). Entries are append-only and their state is updated by the change that
resolves them, never by deletion (FR-233), so the file reads as a history rather than a snapshot.
Latent findings are recorded with the condition that would make them fire (FR-232), which is what
distinguishes this log from a test report: the framework's MySQL schema-state occurrence is
unreachable while the local driver is SQLite, so no assertion would ever have caught it, and it is
still a real defect waiting on a driver change.

**Rejected**: an automated assertion in the test suite as the primary guard (clarification 3 chose
otherwise, and an assertion records only the case it asserts — it cannot carry a latent finding, a
reproduction command, or a resolution history); a log kept outside the spec folder (this skill writes
only inside `specs/003-php-deprecation-cleanup/`, and a finding log divorced from the spec that
produced it loses the citations that make it traceable).

## Remaining implementation-level questions (carried to plan/impl)
- Which artifact installs the display rule — the front controller directly, or a repository-held PHP
  settings file it honours (integration choice); the rule must not depend on host configuration.
- Whether the framework's own exception page still renders in full under debug mode (spec assumes yes
  — it is a complete document, not a prepended fragment).
- Whether the regression log is backfilled with findings predating this feature (spec assumes no —
  entries begin with the 2026-09-11 diagnosis).
