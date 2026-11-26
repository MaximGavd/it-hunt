# Regression Log: PHP 8.5 Deprecation Cleanup

Every finding diagnosed while investigating the deprecation notices on `http://127.0.0.1:8000/`, one
section per finding, each carrying five parts: **Symptom**, **Location**, **Reproduction**,
**Impact**, **State** (FR-230/231). The log is append-only — an entry's state is updated by the change
that resolves it and the entry itself is never deleted (FR-233). Latent findings are recorded with the
condition that would make them fire (FR-232).

State vocabulary: `Open` — diagnosed, not yet fixed. `Resolved (<date>)` — fixed, with the change that
did it named. `Latent` — real but unreachable under the current configuration, with its trigger
stated. Every entry below was diagnosed on 2026-09-11 against PHP 8.5.8 and Laravel 12.13.0, with
`APP_ENV=local`, `APP_DEBUG=true`, and `DB_CONNECTION=sqlite`.

## Finding 1 — Deprecated PDO constant in the application's own database configuration

**Symptom**: Two `Deprecated: Constant PDO::MYSQL_ATTR_SSL_CA is deprecated since 8.5, use
Pdo\Mysql::ATTR_SSL_CA instead` notices are raised on every request.

**Location**: `config/database.php` line 61 (the `mysql` connection) and line 81 (the `mariadb`
connection), inside the `options` array each definition builds.

**Reproduction**: `grep -n "MYSQL_ATTR_SSL" config/database.php`, then fetch any route and read the
raw body.

**Impact**: Two of the four notices that pollute every response body. This is the half of the defect
the repository owns and can fix directly by renaming the attribute (FR-210).

**State**: Resolved (2026-11-26) — by T009: both the `mysql` and `mariadb` option arrays in
`config/database.php` now key on `\Pdo\Mysql::ATTR_SSL_CA`; the `env('MYSQL_ATTR_SSL_CA')` value is
untouched. A fresh config load raises no notice naming `config/database.php` of this repository.
Evidence in `## Verification — Phase 4 / User Story 2`.

## Finding 2 — The framework's base configuration raises the same deprecation

**Symptom**: Two further identical notices, naming a path under `vendor/` rather than the application.

**Location**: `vendor/laravel/framework/config/database.php` lines 62 and 82. Laravel merges its own
base configuration alongside the application's during bootstrap, so both files are evaluated and both
raise the notice.

**Reproduction**: `grep -rn "MYSQL_ATTR_SSL" vendor/laravel/framework/config/database.php`, then fetch
any route and read the raw body — the vendor-path notices appear before the application-path ones,
because the base configuration is merged first.

**Impact**: The other two of the four notices. Not repository-owned, so it cannot be fixed by editing
the file: any hand edit is erased by the next dependency install and the defect returns silently on
every other machine. It is covered by the response-body rule instead (FR-212).

**State**: Resolved (2026-11-26) — neutralized by the response-body rule installed in
`public/index.php` (T004), not by editing `vendor/`. After T009 these two notices are the only
config-load deprecations still raised; they are still raised and still recorded in
`storage/logs/laravel.log`, and no longer reach the response body. Evidence in
`## Verification — Phase 4 / User Story 2`.

## Finding 3 — Diagnostics are written into the HTTP response body

**Symptom**: PHP diagnostics are rendered as HTML fragments into the response rather than sent to a
log, because the runtime's display setting directs them to standard output.

**Location**: Runtime configuration — `display_errors` resolves to `STDOUT` under
`/opt/homebrew/etc/php/8.5/php.ini`, with `error_reporting` at its full value. Nothing in the
repository overrides it.

**Reproduction**: `php -i | grep -E "^(error_reporting|display_errors|Loaded Configuration)"`.

**Impact**: This is the root cause of every symptom below. Findings 1 and 2 are merely what is being
displayed; this finding is why anything is displayed at all. It also means the guarantee currently
depends on host configuration rather than on the repository, so the defect follows the app to any
deployment shipping the PHP default (FR-200/203).

**State**: Resolved (2026-09-11) — by the response-body rule installed in `public/index.php` as its
first statement (T004): `ini_set('display_errors', '0')`, `ini_set('log_errors', '1')` and
`ini_set('error_log', __DIR__.'/../storage/logs/laravel.log')`. The repository now overrides the host
setting before the framework bootstrap is required, so the guarantee no longer depends on
`/opt/homebrew/etc/php/8.5/php.ini`. Observed after the change: `curl -s http://127.0.0.1:8000/` and
`curl -s http://127.0.0.1:8000/up` each return a body with zero `Deprecated` occurrences, while all
four notices for the same request appear in `storage/logs/laravel.log`. `error_reporting()` was
measured inside the request at the point the rule takes effect and still returns `30719` — the
baseline value, unlowered (FR-221).

## Finding 4 — Injected markup precedes the doctype, forcing quirks mode

**Symptom**: Eight lines of `<br />` and `<b>` markup are emitted before `<!DOCTYPE html>`, so the
browser parses the page in quirks mode and the stray fragment sits ahead of the `<html lang="en">`
element.

**Location**: The start of every HTML response body, immediately after the response headers.

**Reproduction**: `curl -s http://127.0.0.1:8000/ | head -20` — the doctype appears only after the
diagnostic markup.

**Impact**: Quirks-mode layout on every page; assistive technology meets content before the element
that declares the document language; crawlers parse a malformed document, which puts the structured
data on public pages at risk (NFR-201, NFR-203).

**State**: Resolved (2026-09-11) — by the same `public/index.php` rule (T004); nothing in
`config/database.php` was renamed yet, so the notices are still raised and are simply no longer
displayed. Observed after the change: `curl -s http://127.0.0.1:8000/ | head -20` starts at
`<!DOCTYPE html>` on line 1 with `<html lang="en" class="dark">` on line 2 — zero injected lines ahead
of the doctype, against eight in the baseline. The same holds for the `/up` health route.

## Finding 5 — Response bodies disclose absolute server filesystem paths

**Symptom**: Each notice names the full path of the file that raised it, so the response exposes the
server's directory layout and the dependency tree's location to any unauthenticated visitor.

**Location**: The diagnostic text itself, in the body of every response.

**Reproduction**: `curl -s http://127.0.0.1:8000/ | grep -c "/Users/"` — a non-zero count is the
disclosure.

**Impact**: Information disclosure on every public page, including the Talent-facing search and
vacancy routes. The framework version and the PHP version are disclosed alongside the path
(NFR-202, SC-207).

**State**: Resolved (2026-09-11) — by the same `public/index.php` rule (T004). Observed after the
change: `curl -s http://127.0.0.1:8000/ | grep -c "/Users/"` returns `0`, against `4` in the baseline;
`curl -s http://127.0.0.1:8000/up | grep -c "/Users/"` also returns `0`. The paths were not redacted —
they moved to `storage/logs/laravel.log`, where they belong and where no unauthenticated visitor
reads them.

## Finding 6 — Machine clients cannot consume the application

**Symptom**: The `application` and `application-mcp` MCP servers both fail to connect, reporting a
`405` whose body text is the deprecation notice itself rather than a protocol error.

**Location**: Any route a machine client reads — the polluted prefix is prepended before the declared
payload, so the response never parses under the content type it declares.

**Reproduction**: Connect either MCP server to `http://127.0.0.1:8000/`; the failure text begins
`Error POSTing to endpoint: br / b Deprecated /b : Constant PDO::MYSQL_ATTR_SSL_CA is deprecated`.

**Impact**: This is the reported breakage and the reason the request was raised. It is invisible in a
browser, which tolerates the stray markup, and fatal to every strict parser (FR-202, SC-202).

**State**: Open — the transport half is fixed, the endpoint half never existed. Before/after recorded
under T007 on 2026-09-11, both measured against `http://127.0.0.1:8000/` after `php artisan config:clear`.
**Before** (baseline section above): the client's failure text was
`Error POSTing to endpoint: br / b Deprecated /b : Constant PDO::MYSQL_ATTR_SSL_CA is deprecated` — a
`405` whose body carried four deprecation notices and four absolute paths ahead of any payload.
**After** the T004 rule: the identical request — `POST /` with `Content-Type: application/json`,
`Accept: application/json, text/event-stream`, `MCP-Protocol-Version: 2025-06-18` and a JSON-RPC
`initialize` body — returns `HTTP/1.0 405 Method Not Allowed`, `Allow: GET, HEAD`,
`Content-Type: application/json`, a 10911-byte body that `json_decode(..., JSON_THROW_ON_ERROR)`
parses with **zero bytes stripped**, and `grep -c 'Deprecated' ` over that body returns `0`. The
deprecation markup that made the response unparseable is gone; that is the half this feature owns and
it is verified fixed (FR-202).
What remains is not a transport defect and no output rule can reach it: **the application implements
no MCP endpoint**. `php artisan route:list` registers `/` as `GET|HEAD` only (`home ›
HomePageController@index`) and no route anywhere matches `mcp`; `command grep -i mcp composer.json
composer.lock routes/ app/ bootstrap/ config/` returns nothing, so no MCP server package is installed
either. The `application-mcp` entry in `~/.claude.json` is
`{"type":"http","url":"http://127.0.0.1:8000/"}` — it points at the Laravel application root, not at a
Streamable-HTTP MCP endpoint. Even a `200` there would not complete a handshake: the body carries
`message`/`exception`/`file`/`line`/`trace`, no `jsonrpc` member. So SC-202's first clause (a
structured payload parses under a strict parser in 100% of attempts) is **met**, and its second clause
(`application-mcp` completes its connection) is **blocked on a missing precondition** — the
application exposing an MCP endpoint — which `plan.md` places outside this feature ("No route, screen,
table, or column changes"). Adding one would invent a feature surface the spec disclaims, so T007 is
left unticked rather than satisfied by widening scope.

## Finding 7 — Latent: the same constant in the framework's MySQL schema-state path

**Symptom**: None today. The same deprecated constant is referenced in a code path that the current
configuration never reaches.

**Location**: `vendor/laravel/framework/src/Illuminate/Database/Schema/MySqlSchemaState.php` lines 114
and 138.

**Reproduction**: `grep -n "MYSQL_ATTR_SSL" vendor/laravel/framework/src/Illuminate/Database/Schema/MySqlSchemaState.php`. It would fire on a schema dump or load executed against a MySQL or MariaDB connection.

**Impact**: Nil while `DB_CONNECTION=sqlite`. It becomes two more notices — on a CLI path rather than
an HTTP one — the moment a MySQL driver is active and a schema dump runs. Recorded here precisely
because no automated assertion against the current configuration would ever reach it (FR-232).

**State**: Latent — triggers when a MySQL or MariaDB connection is active and a schema dump or load
is executed.

---

## Baseline — captured 2026-09-11 (pre-fix)

Reference evidence for the **Reproduction** lines of findings 1–7 above, captured before any change in
this feature landed (tasks T001/T002). Nothing here resolves a finding — every state above stays as
written. Later findings continue to be appended below this section.

Captured against the app already serving on `http://127.0.0.1:8000/`, after
`php artisan config:clear` (quickstart.md first-time setup), so `config/database.php` was evaluated
fresh rather than read from a cached config file. Environment at capture time: `APP_ENV=local`,
`APP_DEBUG=true`, `DB_CONNECTION=sqlite`, Laravel Framework 12.13.0, `composer.json` still declaring
`"php": "^8.2"`.

### Runtime — `php -v`

```
PHP 8.5.8 (cli) (built: Jul  1 2026 03:46:27) (NTS)
Copyright (c) The PHP Group
Built by Homebrew
Zend Engine v4.5.8, Copyright (c) Zend Technologies
    with Zend OPcache v8.5.8, Copyright (c), by Zend Technologies
```

### Resolved output settings — `php -i | grep -E "^(error_reporting|display_errors|Loaded Configuration)"`

```
Loaded Configuration File => /opt/homebrew/etc/php/8.5/php.ini
display_errors => STDOUT => STDOUT
error_reporting => 30719 => 30719
```

`php --ini` reports scan directory `/opt/homebrew/etc/php/8.5/conf.d` with **no** additional `.ini`
files parsed, and no SAPI-specific override exists, so the built-in server handling the request below
resolves the same two values. The ini source lines are `error_reporting = E_ALL` (line 481) and
`display_errors = On` (line 498).

`30719` is the **full** reporting level on this runtime, not a lowered one: `php -r` confirms
`E_ALL === 30719`, `E_ALL & ~error_reporting() === 0`, and `error_reporting() & E_DEPRECATED` set.
This is the value later phases must leave unchanged (FR-221, research decision 4) — the fix suppresses
display only.

### Response body — first 20 lines of `curl -s http://127.0.0.1:8000/`

```
<br />
<b>Deprecated</b>:  Constant PDO::MYSQL_ATTR_SSL_CA is deprecated since 8.5, use Pdo\Mysql::ATTR_SSL_CA instead in <b>/Users/maximgavdzinschi/Desktop/it-hunt/it-hunt/vendor/laravel/framework/config/database.php</b> on line <b>62</b><br />
<br />
<b>Deprecated</b>:  Constant PDO::MYSQL_ATTR_SSL_CA is deprecated since 8.5, use Pdo\Mysql::ATTR_SSL_CA instead in <b>/Users/maximgavdzinschi/Desktop/it-hunt/it-hunt/vendor/laravel/framework/config/database.php</b> on line <b>82</b><br />
<br />
<b>Deprecated</b>:  Constant PDO::MYSQL_ATTR_SSL_CA is deprecated since 8.5, use Pdo\Mysql::ATTR_SSL_CA instead in <b>/Users/maximgavdzinschi/Desktop/it-hunt/it-hunt/config/database.php</b> on line <b>61</b><br />
<br />
<b>Deprecated</b>:  Constant PDO::MYSQL_ATTR_SSL_CA is deprecated since 8.5, use Pdo\Mysql::ATTR_SSL_CA instead in <b>/Users/maximgavdzinschi/Desktop/it-hunt/it-hunt/config/database.php</b> on line <b>81</b><br />
<!DOCTYPE html>
<html lang="en" class="dark">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">


        
        <style>
            html {
                background-color: oklch(0.145 0 0);
            }
```

Counts over the whole body: four `Deprecated` notices, eight lines of injected markup ahead of the
doctype (`<!DOCTYPE html>` is line 9), and four occurrences of `/Users/`. The body measures roughly
32.4-32.5 KB, but that size is **not** a baseline: it varies by a few dozen bytes between requests
with no code change, because the Inertia `quote` prop is chosen at random per request. No later phase
should compare an "after" body length against it; only the three counts above are stable. The two
`vendor/` notices precede the two application ones, exactly as finding 2 predicts from the merge
order. This is the "before" half of SC-201 (four notices present; body does not start at the doctype)
and of SC-207 (`curl -s http://127.0.0.1:8000/ | grep -c "/Users/"` = 4, not 0).

### Inventory of the deprecated SSL certificate-authority constant (T002, FR-210/212)

`command grep -rn "MYSQL_ATTR_SSL_CA" .` over the whole tree excluding `.git` — eight hits **at
capture time, before this baseline section was appended**, of which two are prose inside this spec
folder (lines 16 and 108 of this file) and six are code. That eight-hit total is not reproducible by
re-running the command today: the appended baseline section is itself full of prose hits, so the
present total is much larger. The stable, reproducible figure is the **six code occurrences** below:

| Owner | File | Line | Occurrence | Covered by |
|---|---|---|---|---|
| Repository | `config/database.php` | 61 | `PDO::MYSQL_ATTR_SSL_CA` in the `mysql` connection `options` | Finding 1 |
| Repository | `config/database.php` | 81 | `PDO::MYSQL_ATTR_SSL_CA` in the `mariadb` connection `options` | Finding 1 |
| `vendor/` | `vendor/laravel/framework/config/database.php` | 62 | `PDO::MYSQL_ATTR_SSL_CA` in the framework's base `mysql` connection | Finding 2 |
| `vendor/` | `vendor/laravel/framework/config/database.php` | 82 | `PDO::MYSQL_ATTR_SSL_CA` in the framework's base `mariadb` connection | Finding 2 |
| `vendor/` | `vendor/laravel/framework/src/Illuminate/Database/Schema/MySqlSchemaState.php` | 114 | `\PDO::MYSQL_ATTR_SSL_CA` in an `isset()` guard | Finding 7 (latent) |
| `vendor/` | `vendor/laravel/framework/src/Illuminate/Database/Schema/MySqlSchemaState.php` | 138 | `\PDO::MYSQL_ATTR_SSL_CA` read into `LARAVEL_LOAD_SSL_CA` | Finding 7 (latent) |

Two repository-owned occurrences, four under `vendor/`. Every line number asserted by findings 1, 2
and 7 matches the files as they stand today, and the inventory turned up **no occurrence those three
findings do not already account for** — so no new finding is opened by T002.

Two things the inventory deliberately does not flag. The string `env('MYSQL_ATTR_SSL_CA')` on the same
lines is the *environment key*, not the deprecated constant; FR-213 requires it to stay exactly as it
is, so the rename touches only the array key to its left. And the four `vendor/` occurrences are
read-only for the whole of this feature (FR-212, research decision 3) — they are neutralized by the
output rule, never edited.

### Method note

The repository's interactive `grep` is a wrapper that passes `--ignore-files`, so it honours
`.gitignore` and silently skips `vendor/` (which `.gitignore` excludes). Any later phase re-running an
inventory must invoke `command grep` or name `vendor/` explicitly, or it will see two occurrences
where there are six.

---

## Finding 8 — The inventory's hit-split sentence miscounts the code occurrences

**Symptom**: The prose introducing the T002 inventory table states that the eight hits break down as
"four are prose inside this spec folder and four are code". The true split at the moment the inventory
was taken is two prose and six code. The sentence contradicts the table printed directly beneath it,
which lists six code occurrences, and the summary line beneath that table, which reads "Two
repository-owned occurrences, four under `vendor/`" — also six.

**Location**: `specs/003-php-deprecation-cleanup/regression.md` line 207, inside the section
`### Inventory of the deprecated SSL certificate-authority constant (T002, FR-210/212)`.

**Reproduction**: `command grep -rn --exclude-dir=.git "MYSQL_ATTR_SSL_CA" .` returns six code hits —
`config/database.php` lines 61 and 81, `vendor/laravel/framework/config/database.php` lines 62 and 82,
and `vendor/laravel/framework/src/Illuminate/Database/Schema/MySqlSchemaState.php` lines 114 and 138.
Against the log as it stood before the baseline section was appended, the only prose hits were
`regression.md` lines 16 and 108, so eight total is two prose plus six code, not four plus four. Run
against the log as it stands today the total is twenty, because the appended baseline section itself
now contains fourteen prose hits.

**Impact**: The eight-hit total is right and the table is right, so no occurrence is actually missing —
the inventory is complete. The defect is the narrative sentence: a later phase that reads it instead of
the table would conclude four code occurrences exist and would leave two of the six unaccounted for,
two of them the repository-owned ones the rename in `config/database.php` must touch (FR-210) and two
of them the `vendor/` ones covered by the response-body rule rather than by editing (FR-212).

**State**: Resolved (2026-09-11) — corrected in the baseline section's inventory sentence, which now
states the split as two prose plus six code, marks the eight-hit total as a capture-time figure taken
before the baseline section was appended, and names the six code occurrences as the stable,
reproducible figure.

## Finding 9 — The recorded body byte size is not reproducible between requests

**Symptom**: The baseline records "Counts over the whole 32,480-byte body". Repeated fetches of the
same URL, with no change to the application, return bodies of differing length — 32,415, 32,422,
32,442, 32,452, 32,458, 32,475 and 32,480 bytes were all observed within a single minute.

**Location**: `specs/003-php-deprecation-cleanup/regression.md` line 199, the counts paragraph of the
section `### Response body — first 20 lines of `curl -s http://127.0.0.1:8000/``.

**Reproduction**: `for i in 1 2 3 4 5; do curl -s http://127.0.0.1:8000/ | wc -c; done`. Diffing two
consecutive bodies locates the variance in the Inertia `quote` prop, which the framework picks at
random per request, so its length changes with the quote selected.

**Impact**: The three counts the baseline actually rests on are stable and did reproduce exactly —
four `Deprecated` notices, `<!DOCTYPE html>` on line 9 with eight lines of injected markup ahead of it,
and four occurrences of `/Users/`. Only the byte size is unstable. A later phase that treats 32,480 as
a fixed "before" figure and compares an "after" body against it would read a difference that the fix
did not cause, and could misattribute it to the removed diagnostic bytes when scoring SC-201 or
SC-207.

**State**: Resolved (2026-09-11) — corrected in the baseline section's counts paragraph, which no
longer records 32,480 bytes as a fixed figure: it keeps the three stable counts, gives the size only
as an approximate 32.4-32.5 KB range, and states that the length varies per request because of the
random Inertia `quote` prop and is therefore not a comparison baseline.

## Finding 10 — The tree-wide hit totals quoted inside finding 8 drift with every append

**Symptom**: Finding 8's **Reproduction** states that running the inventory command "against the log
as it stands today the total is twenty, because the appended baseline section itself now contains
fourteen prose hits". Neither number reproduces. Immediately before this entry was appended the
tree-wide total was twenty-one, of which fifteen were prose hits in this log — twelve of those inside
the baseline section, not fourteen, the other three being the two finding reproduction lines and
finding 8's own command line. The figure is self-referential: this log is inside the searched tree, so
every append to it raises the total, and appending this very entry raises it again.

**Location**: `specs/003-php-deprecation-cleanup/regression.md`, the **Reproduction** paragraph of
`## Finding 8 — The inventory's hit-split sentence miscounts the code occurrences`.

**Reproduction**: from the repository root,
`command grep -rn --exclude-dir=.git "MYSQL_ATTR_SSL_CA" . | wc -l` against
`command grep -c "MYSQL_ATTR_SSL_CA" specs/003-php-deprecation-cleanup/regression.md` — twenty-one
and fifteen at the time of writing, against the twenty and fourteen the entry asserts.

**Impact**: Narrow. The load-bearing half of that same **Reproduction** — the six code occurrences with
their exact file and line — reproduces byte-for-byte, and the corrected inventory sentence in the
baseline section is accurate, so nothing in the T002 inventory is wrong. What is wrong is a second
non-reproducible count recorded as if it were fixed, the same class of defect finding 9 diagnosed for
the body byte size. It is left unrepaired here because the log is append-only and an entry's body is
never reworded once written (FR-233); it is recorded so that a reader running the command and seeing a
different total knows the difference is the log growing, not an occurrence appearing. Any later phase
citing a hit total must exclude this file or state the count as of a named moment (FR-231).

**State**: Open.

## Finding 11 — Deprecations raised after the framework installs its error handler are discarded entirely

**Symptom**: A deprecation raised once `Illuminate\Foundation\Bootstrap\HandleExceptions` has run
reaches no log at all. It is not displayed, it is not written to PHP's `error_log`, and it does not
appear in `storage/logs/laravel.log`. The four notices this feature was raised about are *not* in this
class — they fire during `LoadConfiguration`, before that bootstrapper exists — which is exactly why
the defect stayed invisible.

**Location**: `config/logging.php` line 35, `'deprecations' => ['channel' => env('LOG_DEPRECATIONS_CHANNEL', 'null')]`,
with `.env` line 20 and `.env.example` line 20 both setting `LOG_DEPRECATIONS_CHANNEL=null`. The
`null` channel is a Monolog `NullHandler` (`config/logging.php` lines 121-124), which discards. The
consuming code is `HandleExceptions::handleError()` /
`handleDeprecationError()` in
`vendor/laravel/framework/src/Illuminate/Foundation/Bootstrap/HandleExceptions.php` lines 68-108:
a deprecation is routed to that channel and the handler returns without deferring to PHP, so PHP's
own `log_errors`/`error_log` machinery never sees it either.

**Reproduction**: with the T004 rule in place, add
`trigger_error('PROBE', E_USER_DEPRECATED);` to `public/index.php` after `$app->handleRequest(...)`,
fetch `http://127.0.0.1:8000/`, then search the response body and `storage/logs/laravel.log` for
`PROBE` — both return zero matches, while the four configuration-load notices from the same request
are present in the log. Repeating the fetch with the three `ini_set` lines of the T004 rule commented
out gives the same result for `PROBE` (zero matches anywhere) and restores the four notices to the
response body, which is what identifies this as pre-existing rather than caused by the rule.

**Impact**: A residual gap against FR-220 ("record every raised deprecation to the application log")
and FR-222, narrower than the defect this feature answers but of the same shape: a deprecation raised
by application code, by a service provider, or by a package during request handling is lost silently.
It is **not** a regression introduced by T004 — the control run above shows the loss is identical
before and after — and T004 is a strict net gain, moving four notices from the response body into the
log while losing nothing. Closing this gap requires a change to the deprecations channel, which lands
outside the three repository files `plan.md` scopes this feature to (`public/index.php`,
`config/database.php`, `composer.json`), and `.env` is untracked so a local edit there would not make
the guarantee hold from the repository alone. Recorded here rather than fixed, so the decision is
taken deliberately.

**State**: Open — the front-controller rule (T004) does not reach it, because the framework's own
error handler consumes the diagnostic before PHP's logging machinery would.

## Finding 12 — The lock file cannot be refreshed on this runtime without ignoring the PHP upper bound

**Symptom**: `composer update --lock` fails on PHP 8.5.8 with "Your requirements could not be resolved
to an installable set of packages", naming `nette/schema` v1.3.2 (`php 8.1 - 8.4`), `nette/utils`
v4.0.6 (`php 8.0 - 8.4`) and `league/config` v1.2.0 (which pulls `nette/schema`). The failure is about
the *runtime* being 8.5.8, not about the declared floor: it reproduces identically with
`"php": "^8.2"` and with `"php": "^8.4"`.

**Location**: `composer.lock` — the locked versions of `nette/schema`, `nette/utils` and
`league/config`; `composer.json` declares neither a `config.platform.php` override nor any constraint
that would relax it.

**Reproduction**: `composer update --lock` from the repository root → resolution failure as above.
`composer update --lock --ignore-platform-req=php+` → succeeds. The `+` suffix ignores only the
*upper* bound of a platform requirement, so the floor raised by T003 is still enforced.

**Impact**: T003 could only refresh the lock through `--ignore-platform-req=php+`. That flag changed
no package version — a before/after comparison of all 112 locked package versions is identical — and
`composer install --dry-run --ignore-platform-req=php+` reports "Nothing to install, update or
remove", so the installed `vendor/` tree still matches the lock. Three incidental metadata fields did
change, written by Composer 2.10.2 rather than by the version that last wrote the lock:
`content-hash` (expected — it tracks the `composer.json` edit), `plugin-api-version` 2.6.0 → 2.9.0,
and the empty `stability-flags` / `platform-dev` values rendered as `{}` instead of `[]`. The direct
consequence for a later phase is that **T017's dependency reinstall must also pass
`--ignore-platform-req=php+`** or it will fail before it can diff the tree, and SC-204 would be scored
against a command that never ran.

**State**: Open — not a defect this feature undertakes to fix (it is an upstream constraint on three
transitive packages), recorded because it constrains how T003 and T017 must be executed and would
otherwise read as an unexplained deviation.

## Finding 13 — Latent: Composer's platform check writes its own message into the response body once display is off

**Symptom**: On a runtime below the floor T003 raised, `vendor/composer/platform_check.php` writes
`Composer detected issues in your platform: Your Composer dependencies require a PHP version ">= 8.4.0".`
into the response body as its first bytes, before `<!doctype html>`, and then throws an uncaught
`RuntimeException`. The `echo` branch that produces it is guarded by `if (!ini_get('display_errors'))`
— it fires *because* the T004 rule sets `display_errors` to `0`, and it is reached because the
autoloader is required at `public/index.php` line 19, after the rule at lines 7-9.

**Location**: `vendor/composer/platform_check.php` lines 6 and 11-19, regenerated by T003 so that it
now tests `PHP_VERSION_ID >= 80400` where it previously tested `80200`; combined with
`public/index.php` lines 7-9 (the T004 rule) and line 19 (`require __DIR__.'/../vendor/autoload.php'`).

**Reproduction**: not reachable directly on this machine, since the runtime is 8.5.8 and the check
passes. Simulated faithfully by copying `vendor/composer/platform_check.php` to a scratch path with
`80400` rewritten to `90000`, fronting it with a controller carrying the exact three `ini_set` lines
of the T004 rule, serving it with `php -S 127.0.0.1:8013`, and fetching `/` — the body returned is
`Composer detected issues in your platform:` followed by the version line, with the document never
reached. Under `PHP_SAPI === 'cli'` the same branch writes to `STDERR` instead, which is why the
defect is invisible from `php artisan` and only appears over HTTP.

**Impact**: Narrow today and nil on any runtime this feature supports — FR-211 raises the floor to 8.4
precisely so that a lower runtime is out of contract, and the simulated body is Composer's own text
rather than a PHP diagnostic, carrying no absolute path and, in this branch, no runtime version
string. It is recorded because it is the one place where T003 and T004 interact adversely: raising the
floor widened the set of runtimes on which the check fails, while the display rule is exactly the
condition that turns that failure into prepended body bytes rather than a silent throw. A deployment
that lands on PHP 8.2 or 8.3 would see FR-200 and FR-201 broken by the very pair of changes installed
to satisfy them, and the operator would read a Composer message instead of a page.

**State**: Latent — fires when the application is served over HTTP on a runtime older than PHP 8.4
with the raised floor in `composer.lock` and the T004 rule both in place. It cannot fire on the 8.5.8
runtime this feature is developed against.

## Finding 14 — The Vitest suite the plan requires to keep passing does not exist

**Symptom**: `plan.md` line 38 states "PHPUnit and Vitest suites MUST continue to pass unchanged", but
the repository has no Vitest suite to run. `package.json` declares no `test` script, no `vitest` and no
`@vitest/*` dependency, there is no `vitest.config.*` at the repository root, `node_modules/.bin/vitest`
does not exist, and no JavaScript test file is present under `resources/`. The PHPUnit half runs and
passes — `php artisan test` reports `Tests: 53 deprecated, 13 passed (309 assertions)` with zero
failures — so only the JavaScript half of the gate is unrunnable.

**Location**: `specs/003-php-deprecation-cleanup/plan.md` line 38, against `package.json` (`scripts`
and `devDependencies`) and the absence of any `vitest.config.*` or JavaScript test file in the tree.

**Reproduction**: `command grep -n "Vitest" specs/003-php-deprecation-cleanup/plan.md` names the gate;
`command grep -n '"test' package.json` returns nothing, `ls node_modules/.bin/vitest` reports
`No such file or directory`, and `ls vitest.config.*` matches nothing. `php artisan test` runs the
PHPUnit half to completion.

**Impact**: One half of a stated quality gate cannot be executed, so any phase that reports "the
existing suites still pass" is reporting on PHPUnit alone. The `53 deprecated` count in the PHPUnit
run is pre-existing noise from the unrenamed constant in `config/database.php` lines 61 and 81 and is
expected to fall to zero once T009 lands — it is not a failure and not caused by Phase 2. The risk is
purely one of false assurance: a reader of the plan would believe a JavaScript regression barrier
exists where none does.

**State**: Open — the gate is named by the plan and is not runnable; nothing in this feature's scope
adds a Vitest suite, so it stays open until the plan's gate is corrected or a suite is introduced.

---

## Verification — Phase 3 / User Story 1 — captured 2026-09-11 (post-T004)

Evidence for T006 (FR-202), T007 (SC-202) and T008 (NFR-202, SC-207). Captured against the app
already serving on `http://127.0.0.1:8000/` after `php artisan config:clear`, so `config/database.php`
was evaluated fresh per request (spec.md edge case "configuration is cached"). `config/database.php`
is deliberately still **unchanged** at this point — the deprecated constant is still on lines 61 and
81 and all four notices are still genuinely raised, as `php artisan route:list` shows on the CLI and
as `storage/logs/laravel.log` records for every HTTP request. That is the point: it proves the T004
rule alone neutralizes the `vendor/`-raised notices (FR-212), with the rename (T009) still pending.
Environment: `APP_ENV=local`, `APP_DEBUG=true`, `DB_CONNECTION=sqlite`, PHP 8.5.8, Laravel 12.13.0,
requests made unauthenticated (no session, no credentials) — the visitor NFR-202 protects.

Bodies were written to disk with `curl -s -D <headers> -o <body>` and read back raw. Nothing was
trimmed, and no leading bytes were stripped before parsing: `json_decode($body, false, 512,
JSON_THROW_ON_ERROR)` was given byte 0 of the file, and the HTML check is
`stripos($body, '<!doctype html>') === 0`.

### T006 — structured content types parse strictly (FR-202)

The application's own code declares **no** structured content type: `command grep -rn
"response()->json\|JsonResponse\|event-stream\|->stream("` over `app/` and `routes/` returns nothing.
Every structured payload the app serves therefore comes from the framework — Inertia's
`application/json` page responses and the framework's `application/json` error payloads. **No
`text/event-stream` surface exists in this application**, so that half of the contract's
structured-type list has no route class to test; it is recorded as absent rather than passed.

| Route class | Request | Status | Content-Type | Bytes | Strict parse | Leading bytes |
|---|---|---|---|---|---|---|
| Inertia payload | `GET /` + `X-Inertia` | 200 | `application/json` | ~4.1 K, varies | OK | `{"component":"home` |
| Inertia payload | `GET /jobs` + `X-Inertia` | 200 | `application/json` | ~7.0-7.1 K, varies | OK | `{"component":"sear` |
| Inertia payload | `GET /login` + `X-Inertia` | 200 | `application/json` | ~4.1-4.2 K, varies | OK | `{"component":"auth` |
| Inertia payload | `GET /register` + `X-Inertia` | 200 | `application/json` | ~4.1-4.2 K, varies | OK | `{"component":"auth` |
| Inertia partial | `GET /` + `X-Inertia-Partial-Data: quote` | 200 | `application/json` | ~220-265, varies | OK | `{"component":"home` |
| Inertia after redirect | `GET /services` → `/jobs`, followed | 200 | `application/json` | ~7.0-7.1 K, varies | OK | `{"component":"sear` |
| JSON error 401 | `GET /dashboard` + `Accept: application/json` | 401 | `application/json` | 30 | OK | `{"message":"Unauth` |
| JSON error 404 | unknown URI + `Accept: application/json` | 404 | `application/json` | 10219 | OK | `{\n    "message": "` |
| JSON error 404 | `GET /jobs/999999999` + `Accept: application/json` | 404 | `application/json` | 15246 | OK | `{\n    "message": "` |
| JSON error 405 | `POST /` + `Accept: application/json` | 405 | `application/json` | 10911 | OK | `{\n    "message": "` |
| JSON error 405 | `DELETE /jobs` + `Accept: application/json` | 405 | `application/json` | 10916 | OK | `{\n    "message": "` |
| JSON error 419 | `POST /login` no CSRF + `Accept: application/json` | 419 | `application/json` | 14501 | OK | `{\n    "message": "` |
| JSON error 500 | `GET /jobs?q[]=x` + `Accept: application/json` | 500 | `application/json` | 18885 | OK | `{\n    "message": "` |
| MCP initialize | `POST /` JSON-RPC (T007) | 405 | `application/json` | 10911 | OK | `{\n    "message": "` |

The six Inertia rows carry an approximate size marked "varies" rather than a fixed count, and that
size is **not** a comparison baseline: it changes by a few dozen bytes between requests with no code
change, because the shared Inertia `quote` prop is chosen at random per request (the same instability
finding 9 diagnosed for the Phase 1 baseline). Re-measured over five consecutive requests, `GET /`
returned 4080-4157 bytes, `GET /jobs` 7029-7120, `GET /login` 4145-4191, `GET /register` 4106-4185,
and the `quote` partial 224-263. No later phase should compare an "after" body length against them.
Every other **Bytes** figure in the table is exact and did reproduce byte-for-byte on three
consecutive requests — the error payloads carry no random prop. The load-bearing evidence in this
table is the status, declared content type, strict-parse result and leading bytes, none of which
varies.

14 of 14 structured payloads parse under a strict parser with zero prepended and zero appended bytes —
100%. The HTML route classes, checked in the same pass for the FR-201 half of the contract, all begin
at byte 0 with `<!doctype html>`: `/` (~31.5 KB, varies, 200), `/jobs` (~37.0-37.1 KB, varies, 200),
`/login` (~31.6 KB, varies, 200), `/up` (1934 B, 200), `/services` (350 B, 301), `/dashboard` guest
redirect (354 B, 302), 404 (6603 B), 404 on a missing model (6603 B), 419 (6609 B), 405 debug page
(254177 B) and 500 debug page (333277 B). The first three sizes are approximate and **not** a
comparison baseline, for the same reason as the Inertia rows above — those three pages embed the
randomly-selected `quote` prop in their `data-page` attribute, so their length varies per request
(measured 31527-31546, 37054-37084 and 31577-31597 over five consecutive requests each). The
remaining sizes are exact and reproduced byte-for-byte on three consecutive requests. **Zero** of the
28 bodies collected contain the string `Deprecated:`.

The contract's error clause holds in both directions: every error response above **is** the entire
body — a complete JSON error document with its own status code, or a complete HTML error document
from its first byte — never a fragment prepended to another response. Under `APP_DEBUG=true` the
framework's own exception page renders in full and is not suppressed, exactly as spec.md's edge case
requires.

### T007 — `application-mcp` (SC-202)

Recorded in full in the **State** of finding 6 above. Summary: transport clause met (the 405 body is
clean, strictly parseable JSON with zero deprecation markup); connection clause blocked because the
application implements no MCP endpoint.

### T008 — disclosure (NFR-202, SC-207)

NFR-202 names three things; they are measured separately below, and body is separated from header
because NFR-202 and SC-207 govern the **body** only.

| Body class | Absolute paths in body | Dependency locations in body | Runtime version in body |
|---|---|---|---|
| HTML pages `/`, `/jobs`, `/login`, `/up`, redirects | 0 | 0 | 0 |
| HTML 404, 419 (non-debug renderer) | 0 | 0 | 0 |
| Inertia `application/json` payloads (all 6) | 0 | 0 | 0 |
| JSON 401 `Unauthenticated.` | 0 | 0 | 0 |
| **JSON debug error payloads** (404 ×3, 405 ×3, 419, 500) | **31–58 each** | **30–53 each** | 0 |
| **HTML debug exception page** (405, 500) | 0 and 1 | **33 and 54** | **1 each** |

Patterns counted: `/Users/maximgavdzinschi` for absolute paths, `\bvendor/<package>/` for dependency
locations, `PHP[ /]8\.5\.\d+` and `Laravel 1[12]\.\d+\.\d+` for runtime versions. The bare word
"Laravel" in `<title>Laravel` on the HTML pages is the application name, not a version string, and is
not counted.

SC-207 as written ("zero response bodies disclose an absolute server filesystem path") therefore
**fails** on the debug error class: 9 of the 28 bodies disclose. It passes on every other class —
every HTML page, every Inertia payload, the health route and the non-debug error documents are at
zero for all three categories. This disclosure is not produced by this feature and is not reachable
with debug off; it is recorded as finding 15 with the control run that proves it.

One disclosure sits in a **header** rather than a body, so it is outside NFR-202's literal scope but
inside its intent; it is recorded as finding 16.

## Finding 15 — Under debug mode the framework's own error payload discloses absolute paths, dependency locations and runtime versions

**Symptom**: With `APP_DEBUG=true`, any error response an unauthenticated visitor can provoke returns
the framework's debug exception representation, whose body carries the full server path of every frame
in the stack trace. `POST /` with `Accept: application/json` returns a `405` whose 10911-byte JSON body
contains 33 occurrences of `/Users/maximgavdzinschi/Desktop/it-hunt/it-hunt/...` and 32 `vendor/<pkg>/`
dependency locations; `GET /jobs?q[]=x` with the same header returns a `500` with 58 and 53. The HTML
debug exception page renders paths relative to the project root (so it shows 33-54 `vendor/...`
locations but only the one absolute path that appears inside the exception *message*), and prints
`PHP 8.5.8 — Laravel 12.13.0` as a visible footer line — a runtime version string in the body.

**Location**: The framework's exception rendering, selected by `APP_DEBUG`. `.env` line 4 sets
`APP_DEBUG=true`; `config/app.php` line 42 reads it as `'debug' => (bool) env('APP_DEBUG', false)`.
The JSON branch is `convertExceptionToArray()` at
`vendor/laravel/framework/src/Illuminate/Foundation/Exceptions/Handler.php` line 989, which adds
`file`, `line` and `trace` only when the debug flag is on; the HTML branch is the framework's
exception page template, which prints the PHP and Laravel versions. No repository-owned code composes
these bodies.

**Reproduction**: with the app serving on `http://127.0.0.1:8000/` and `APP_DEBUG=true`,
`curl -s -H 'Accept: application/json' -X POST http://127.0.0.1:8000/ | grep -c '/Users/'` → non-zero
(33 occurrences over 31 matching lines), and
`curl -s -X POST http://127.0.0.1:8000/ | grep -c 'PHP 8\.5\.'` → non-zero. **Control run**: start a
second server with the flag off — `APP_DEBUG=false php artisan serve --host=127.0.0.1 --port=8011` —
and repeat both commands against `:8011`. Every count drops to `0`: the `405` JSON body becomes 96
bytes (`{"message": "The POST method is not supported for route /. Supported methods: GET, HEAD."}`),
the `500` JSON body becomes 33 bytes (`{"message": "Server Error"}`), and the HTML error document
becomes 1011 bytes with zero `/Users/`, zero `vendor/` and zero version strings. Both still parse
strictly and still begin at their own first byte.

**Impact**: NFR-202 forbids a response body disclosing absolute server filesystem paths, dependency
locations **or** runtime version details to an unauthenticated visitor, and SC-207 measures "zero
response bodies disclose an absolute server filesystem path" without qualification. Measured over the
28 bodies collected for T006/T008, 9 disclose — every one of them a debug-mode error body. This puts
two spec artifacts in direct tension: spec.md's edge case "Debug mode is on" and
contracts/response-output.md's Errors section both state that the framework's own exception page
"still renders in full" and is "unaffected by this rule", while NFR-202 and SC-207 are written
unconditionally. The disclosure is **not** caused by this feature — it predates T004, is produced
entirely by framework code, and the control run above shows it is nil with the flag off, which is the
posture of any real deployment and therefore of the "unauthenticated visitor" NFR-202 protects.
Closing it from the repository alone would mean changing `APP_DEBUG` (in `.env`, which is untracked)
or the exception handler in `app/` — neither is among the three files `plan.md` scopes this feature to
(`public/index.php`, `config/database.php`, `composer.json`), and suppressing the debug page would
directly contradict the edge case the spec states. Recorded rather than fixed so the decision is
deliberate, and so T008 is not ticked on a criterion that does not hold as written.

**State**: Open — measured failing against SC-207 as literally worded under `APP_DEBUG=true`, passing
under `APP_DEBUG=false`. It stays open until the spec reconciles its debug-mode edge case with NFR-202
and SC-207, since no change inside this feature's three scoped files can satisfy both at once.

## Finding 16 — Every response advertises the runtime version in an `X-Powered-By` header

**Symptom**: All 28 responses collected for T006/T008 — pages, Inertia payloads, the health route and
every error class — carry `X-Powered-By: PHP/8.5.8`. The exact runtime version NFR-202 lists as
something not to disclose is therefore published on every request, in the header block rather than in
the body.

**Location**: PHP's own `expose_php` setting, `On` in `/opt/homebrew/etc/php/8.5/php.ini` (the same
ini file finding 3 names). The header is emitted by the SAPI before any application code runs, so
neither the T004 rule in `public/index.php` nor any framework middleware removes it; nothing in the
repository sets `expose_php`.

**Reproduction**: `curl -sI http://127.0.0.1:8000/ | grep -i X-Powered-By` → `X-Powered-By: PHP/8.5.8`.
Confirmed identical on `/up`, on an Inertia JSON response and on the 404, 405, 419 and 500 classes.

**Impact**: Bounded. NFR-202 and SC-207 both govern the response **body**, and every body outside the
debug error class of finding 15 is clean of version strings — so this breaches neither as written. It
is recorded because it defeats the *intent* of NFR-202's third clause ("runtime version details") on
100% of responses, and because the value it leaks, `8.5.8`, is precisely what tells an attacker which
deprecation set and which CVE set apply. `expose_php` is an ini directive rather than a runtime one,
so `ini_set` cannot change it — it can only be turned off in `php.ini`, or the header stripped by the
web server or a middleware. Both lie outside the three files `plan.md` scopes this feature to, and a
`php.ini` change would reintroduce exactly the host-configuration dependency finding 3 was resolved to
remove.

**State**: Open — outside this feature's scope (header, not body; ini-level, not runtime-settable),
recorded so that a later security pass has the measurement and does not rediscover it.

## Finding 17 — An array-valued query parameter on `/jobs` is an unhandled `TypeError`

**Symptom**: `GET /jobs?q[]=x` returns `500 Internal Server Error`. The exception message is
`Argument #1 ($query) must be of type ?string, array given, called in
/Users/maximgavdzinschi/Desktop/it-hunt/it-hunt/app/Http/Controllers/Candidate/SearchController.php`.
Any unauthenticated visitor can trigger it by hand from the address bar. `page[]`, `sort[]`,
`per_page[]` and a malformed-UTF-8 `q` all return `200`, so the defect is specific to an array reaching
a parameter typed `?string`.

**Location**: `app/Http/Controllers/Candidate/SearchController.php` line 19,
`$query = $request->input('q', $request->input('search'));`, whose value is handed at line 35 to
`SemanticSearch::search()` — declared `public function search(?string $query, ...)` at
`app/Services/Search/SemanticSearch.php` line 24. The request value is never constrained to a scalar,
so an array-valued `q` reaches a `?string` parameter and PHP raises a `TypeError`.

**Reproduction**: `curl -s -o /dev/null -w '%{http_code}\n' 'http://127.0.0.1:8000/jobs?q[]=x'` → `500`.
With `Accept: application/json` the same request returns a `500` JSON payload.

**Impact**: Not a defect of this feature, and not a response-output defect — the 500 body is a complete
error document from its first byte and parses strictly, exactly as the contract requires. It is
recorded for two reasons. First, it is the route class that made a genuine `500` reachable for T006
without introducing a failing route, so the 500 row of that table depends on it. Second, it is a live
unauthenticated 500 on a public page, which the constitution's Radical Simplicity and Security
principles both make worth fixing in whichever feature owns `SearchController`. Fixing it here would
widen this feature past the three files `plan.md` scopes it to.

**State**: Open — surfaced by this feature's verification (FR-232), owned by neither this feature's
scope nor its files; it belongs to whichever change next touches the candidate search controller.

## Finding 18 — The Phase 3 verification table reintroduces the non-reproducible byte counts finding 9 resolved

**Symptom**: The evidence table under `### T006 — structured content types parse strictly (FR-202)`
records a fixed **Bytes** figure per row, and the paragraph below it records fixed sizes for the HTML
route classes — `4128` for the Inertia payload on `GET /`, `7070` on `GET /jobs`, `4123` on
`GET /login`, `31497 B` for the `/` page and `37022 B` for the `/jobs` page. None of those five
figures reproduces. Re-measured on 2026-09-11 against the same server with no change to the
application, `GET /` with `X-Inertia` returned `4123`, `4094`, `4073`, `4118` and `4097` bytes on five
consecutive requests, and `GET /` without it returned `31522`, `31474` and `31507`. This is the same
instability finding 9 diagnosed in the baseline section and recorded as resolved there — it has
reappeared in the section appended for this phase.

**Location**: `specs/003-php-deprecation-cleanup/regression.md`, the **Bytes** column of the T006
evidence table and the HTML-route sentence that follows it, inside
`## Verification — Phase 3 / User Story 1 — captured 2026-09-11 (post-T004)`.

**Reproduction**: `for i in 1 2 3 4 5; do curl -s -H 'X-Inertia: true' -H 'X-Inertia-Version: <hash>'
-o /dev/null -w '%{size_download}\n' http://127.0.0.1:8000/; done` — five different values. The same
loop without the Inertia headers varies likewise. The error-payload rows are not affected: `POST /`
with `Accept: application/json` returned `10911` on three consecutive requests, and the JSON `404`,
`405`, `419` and `500` classes are stable because no random prop reaches them.

**Impact**: Documentation integrity only — no success criterion turns on a byte count, and the claims
those rows actually carry (status, declared content type, strict-parse result and leading bytes) were
independently re-measured and all hold. The cost is that a later phase comparing an "after" body
against `4128` or `31497` reads a difference the change did not cause, which is exactly the
misattribution finding 9 was resolved to prevent. The random Inertia `quote` prop on the home page is
the source in both cases.

**State**: Resolved (2026-09-11) — corrected in the `## Verification — Phase 3 / User Story 1` section,
whose T006 table and following HTML-route sentence no longer present the unstable sizes as fixed
figures: the six Inertia rows and the `/`, `/jobs` and `/login` page sizes are now given as
approximate ranges marked as varying per request, with a note naming the randomly-selected Inertia
`quote` prop as the cause and stating that they are not a comparison baseline. The error-payload,
redirect, `/up` and debug-page sizes are kept exact, having re-measured byte-for-byte identically on
three consecutive requests, as were the status codes, content types, strict-parse results, leading
bytes and the zero `Deprecated:` counts — the load-bearing evidence, which is preserved unchanged.

## Verification — Phase 4 / User Story 2 — captured 2026-11-26 (post-T009)

Environment: PHP 8.5.8, `APP_ENV=local`, `php artisan serve --host=127.0.0.1 --port=8000` started for
the check and stopped afterwards. `php artisan config:clear` was run first so configuration was
evaluated fresh.

### T009 — constant renamed (FR-210)

`config/database.php` lines 61 and 81 now read `\Pdo\Mysql::ATTR_SSL_CA => env('MYSQL_ATTR_SSL_CA'),`
in the `mysql` and `mariadb` definitions respectively (no `class_exists()` guard, no integer literal,
no `@`; research Decision 2). A search of the repository outside `vendor/`, `node_modules/`,
`storage/`, `public/build/` and `specs/` for `MYSQL_ATTR_SSL` returns only those two lines.
`php artisan config:clear` printed exactly two `Deprecated:` notices, both naming
`vendor/laravel/framework/config/database.php` on lines 62 and 82, and none naming this repository's
`config/database.php` (the CLI has no output rule, so display is on).

### T010 — the environment key still reaches the connection (FR-213, SC-206)

`php -d display_errors=0 -r 'var_dump(Pdo\Mysql::ATTR_SSL_CA, @PDO::MYSQL_ATTR_SSL_CA);'` printed
`int(1008)` and `int(1008)`: the two constants are the same integer.

With `MYSQL_ATTR_SSL_CA=/tmp/ca-test.pem` set in `$_SERVER` / `$_ENV` before the application is
booted in-process, `config('database.connections.mysql.options')` and
`config('database.connections.mariadb.options')` both resolved to `{"1008":"/tmp/ca-test.pem"}`.
With the variable unset both resolved to `[]` (`array_filter` drops the null), the same as before the
rename. The key `MYSQL_ATTR_SSL_CA` inside `env()` was not touched. (The shell-environment form of this
probe, `MYSQL_ATTR_SSL_CA=... php artisan tinker`, was refused by the permission system in this run, so
the variable was injected inside the PHP process instead; the resolution path through `env()` and
`config()` is the same.)

### T011 — the page begins at the doctype (FR-201, SC-200/201)

`curl -s http://127.0.0.1:8000/` returned status 200; the first bytes of the body are
`<!DOCTYPE html>\n<html lang="en" class="dark">` (Blade emits the doctype upper-case; HTML doctypes are
case-insensitive and standards mode is selected either way). The body contains zero occurrences of
`Deprecated`, and zero of `<br />` or `<b>`. None of the four notices of findings 1 and 2 are present.

### T012 — what the log records for that request (FR-222, SC-203)

The log was 9174 lines before the request and 9176 after. The two added lines:

```
PHP Deprecated:  Constant PDO::MYSQL_ATTR_SSL_CA is deprecated since 8.5, use Pdo\Mysql::ATTR_SSL_CA instead in .../vendor/laravel/framework/config/database.php on line 62
PHP Deprecated:  Constant PDO::MYSQL_ATTR_SSL_CA is deprecated since 8.5, use Pdo\Mysql::ATTR_SSL_CA instead in .../vendor/laravel/framework/config/database.php on line 82
```

Those are the two vendor notices, with message and origin intact. The two repository-owned notices are
absent because the cause is gone, not because they were dropped.

To measure what is *raised*, independent of the log, a scratch script outside the repository served
`GET /` in-process through the HTTP kernel with `error_reporting=E_ALL`, display on and a recording
handler (one before bootstrap, one wrapping the framework's handler afterwards). It recorded six
deprecations: the two vendor `config/database.php` notices (before bootstrap), and **four**
`Using null as an array offset is deprecated, use an empty string instead` at
`vendor/symfony/http-foundation/ResponseHeaderBag.php:162` (after bootstrap). The first two are in the
log. The four are not: `grep -c ResponseHeaderBag storage/logs/laravel.log` returns `0` for the entire
file. So the request's log is not a complete record of what the request raised; see finding 19. T012
is therefore **not** satisfied as written and is left unticked.

### PHPUnit

`php artisan test` reports `Tests: 216 deprecated, 74 passed (2056 assertions)`, no failures. This is
not comparable with the `53 deprecated, 13 passed` of the baseline: the suite has grown from 66 to 290
tests since, and the "deprecated" count is a number of *tests* in which any deprecation was raised, not
a number of distinct notices. The comparable figure is the distinct list: `phpunit
--display-deprecations` now lists exactly two (`vendor/laravel/framework/config/database.php:62` and
`:82`), where the application's own `config/database.php` lines no longer appear.

## Finding 19 — Per-request cookie-writing deprecations in vendor code are raised on every page and recorded nowhere

**Symptom**: Serving `GET /` raises four `Using null as an array offset is deprecated, use an empty
string instead` deprecations (PHP 8.5). None is displayed (the T004 rule) and none is written to
`storage/logs/laravel.log` or PHP's `error_log`; `grep -c ResponseHeaderBag storage/logs/laravel.log`
returns `0` over the whole file.

**Location**: `vendor/symfony/http-foundation/ResponseHeaderBag.php` line 162, in `setCookie()`:
`$this->cookies[$cookie->getDomain()][...]` is indexed with a cookie whose domain is `null`. The
cookies are the `XSRF-TOKEN` and `laravel_session` ones the application sets on every page (two
`Set-Cookie` headers observed on `GET /`). The loss is by the mechanism of finding 11: the
deprecation fires after `HandleExceptions` is installed and is routed to the `null` deprecations
channel.

**Reproduction**: serve `GET /` in-process with a recording `set_error_handler` installed after
`$kernel->bootstrap()` that wraps the framework's handler, with `error_reporting(E_ALL)`; four
deprecations of this message are recorded. Then fetch `http://127.0.0.1:8000/` and search
`storage/logs/laravel.log` for `ResponseHeaderBag`: no match. (The count of four was measured
in-process; over HTTP the same code path runs, and two cookies are set, but the HTTP-side count was
not independently measured.)

**Impact**: Against FR-222 and SC-203 ("zero net loss of diagnostic information"): a deprecation raised
by a given request cannot be read from the log for it. It is not a regression of this feature
(before T004 these would also have been discarded, not displayed) and is a concrete instance of the
class finding 11 describes, which until now had no observed member. It is vendor-owned (FR-212 forbids
editing it) and closing it needs the deprecations channel changed (`config/logging.php` /
`LOG_DEPRECATIONS_CHANNEL`), which lies outside the three files `plan.md` scopes to.

**State**: Open — outside this phase's scope and the three-file boundary; recorded rather than fixed so
the decision on the deprecations channel is taken deliberately. T012 stays unticked until it is.
