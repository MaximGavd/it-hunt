# Contract: Response Output

This feature adds no route. The rules below bind every route already defined in `routes/web.php` and
`routes/api.php`, including the `/up` health route registered by the application bootstrap, and the
Inertia page responses owned by 001 and 002. Nothing here re-documents those routes; it constrains
what their responses may contain.

## Response body composition

A response body contains the declared payload and nothing else. No PHP diagnostic — deprecation,
notice, warning, or error — may appear in it, on any route, in any environment (FR-200).
An HTML response begins at `<!doctype html>`; no markup may precede it, so the document is parsed in
standards mode with the language-bearing element first (FR-201, NFR-201).
A response declaring a structured content type — `application/json` or `text/event-stream` — parses
under a strict parser for that type with zero prepended or appended bytes (FR-202).
No response body discloses an absolute server filesystem path, a dependency location, or a runtime
version string (NFR-202).

## Diagnostic routing

Diagnostics are removed from the response, never from the record. The reporting level stays at its
full value and no error-suppression operator is introduced; every deprecation raised while handling a
request is written to the application log for that request (FR-220/221/222).
The rule takes effect before any configuration file is evaluated, so a diagnostic raised during
bootstrap is covered by it — a rule applied once routing has begun is not sufficient (FR-203).
Diagnostics raised by code under `vendor/` are covered by this rule alone; that tree is never edited,
patched, or forked (FR-212, SC-204).

## Database connection options

The `mysql` and `mariadb` connection definitions in `config/database.php` reference the SSL
certificate-authority attribute by its non-deprecated name (FR-210). The environment key feeding it is
unchanged, so a value already configured for it reaches the connection with the same effect
(FR-213, SC-206).
Both definitions are evaluated whenever configuration loads, regardless of which driver is active —
so this rule is exercised under the local SQLite setup as well.

## Errors

When a request genuinely fails, the error response is the entire body: a complete error document or a
complete error payload with its status code, never a fragment prepended to another response
(FR-200/201). Under debug mode the framework's own exception page still renders in full — it is a
whole document, not a diagnostic fragment, and this rule does not suppress it.
