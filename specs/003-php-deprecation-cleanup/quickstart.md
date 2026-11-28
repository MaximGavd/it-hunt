# Quickstart: PHP 8.5 Deprecation Cleanup (local dev & verification)

## Prerequisites
- PHP 8.4 or newer (the non-deprecated PDO attribute ships with 8.4; the deprecation being answered
  is raised by 8.5).
- `curl` and a strict JSON parser on the path (the first two verification steps read raw response
  bytes rather than a rendered page).
- Write access to `storage/logs/` (the log check confirms diagnostics are retained, not silenced).

## First-time setup
```bash
php artisan config:clear       # drop cached config so `config/database.php` is evaluated per request
php artisan migrate            # no-op here — this feature adds no table and changes no column
```

## Run
```bash
composer dev                   # serve + queue:listen + pail + vite
```

## Verify (maps to Success Criteria)
1. **Page body (SC-200/201)** — Fetch `http://127.0.0.1:8000/` with `curl -s` and read the raw bytes;
   the body starts at `<!doctype html>`, and none of the four `Deprecated:` notices observed on
   2026-09-11 appear anywhere in it.
2. **Machine client (SC-202)** — Pipe a route that declares a JSON content type into a strict parser;
   it parses with no leading bytes stripped, and the `application-mcp` server completes its
   connection against the app.
3. **Log retention (SC-203)** — Read the application log for the request made in step 1; confirm every
   deprecation raised while handling it is recorded there with its message and origin.
4. **Vendor tree (SC-204)** — Reinstall dependencies from the lock file and diff `vendor/`; zero files
   differ from the distributed contents, proving nothing was patched by hand.
5. **Platform floor (SC-205)** — Confirm `composer.json` declares `php ^8.4`, then confirm the app
   boots and serves a page on the 8.5.x runtime it is developed against.
6. **SSL option (SC-206)** — Set the SSL certificate-authority environment value and open a MySQL
   connection; the attribute reaching PDO is the same one it received before the rename.
7. **Path disclosure (SC-207)** — Search the bodies collected in steps 1 and 2 for the repository's
   absolute path; zero matches.
8. **Regression log (SC-208)** — Open `regression.md`; confirm it carries one entry per diagnosed
   finding — seven at authoring time — and that no entry lacks its symptom, location, reproduction,
   impact, or state.
