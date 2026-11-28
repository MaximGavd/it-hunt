# Phase 1 Data Model: PHP 8.5 Deprecation Cleanup

This feature adds no tables and no columns. The existing schema established by 001 and extended by
002 remains authoritative; any future change ships as its own migration. What this feature edits in
`config/database.php` is the PDO attribute a connection is opened with — a configuration name, not a
stored field — so there is nothing here for a migration to carry.

## Extensions to existing tables

None.

## New tables

None — this feature touches no read or write path over the existing schema.

## Rules & invariants

- **No schema access**: the change is evaluated at configuration load, before any connection is
  opened. No query is added, no row is read, and no row is written (FR-203).
- **Connection contract preserved**: the MySQL and MariaDB connection definitions keep the same
  environment key for the SSL certificate authority and resolve to the same PDO attribute under its
  non-deprecated name; a deployment that already sets that value observes no behavioural change
  (FR-210/213).
- **Privacy**: response bodies MUST NOT disclose absolute server filesystem paths, dependency
  locations, or runtime version details — the diagnostics currently doing so are removed from the
  body and routed to the application log instead (NFR-202, SC-207).
- **GDPR**: no personal data is stored, read, or derived, so the deletion cascade established by the
  existing schema is unchanged.
