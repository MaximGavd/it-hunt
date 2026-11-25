# Regression Log: Automatic Language Translation

Every finding diagnosed while independently verifying spec 005, one section per finding, each
carrying five parts: **Symptom**, **Location**, **Reproduction**, **Impact**, **State**. The log is
append-only — an entry's state is updated by the change that resolves it and the entry itself is
never deleted. Latent findings are recorded with the condition that would make them fire.

State vocabulary: `Open` — diagnosed, not yet fixed. `Resolved (<date>)` — fixed, with the change that
did it named. `Latent` — real but unreachable under the current configuration, with its trigger
stated. Entries 1–4 were diagnosed on 2026-11-16 while verifying Phase 2 (Foundational), against PHP
8.4.23, `anthropic-ai/sdk` v1.8.0 and `TRANSLATION_DRIVER=null`.

## Finding 1 — `i18n:fill` accepts machine output that dropped or altered markup tokens

**Symptom**: A provider answer that strips HTML tags or entities from a catalogue string is written
to the catalogue as an accepted translation. Only the `:name` placeholder multiset, residual `⟦n⟧`
tokens and empty text are checked; markup is neither masked before the call nor compared after it.
FR-412 requires the command to preserve placeholders and markup tokens exactly.

**Location**: `app/Console/Commands/I18nFill.php`, `rejectionReason()` — compares
`TextMasker::placeholders()` only; `app/Services/Translation/TextMasker.php` masks URLs, emails,
phones, placeholders and glossary terms but no markup. The omission is already in `research.md` §2
steps 3–4, which the implementation follows.

**Reproduction**: In a temp dir, copy `lang/en/pagination.php` (holds `&laquo; Previous` and
`Next &raquo;`), add a source file with `t('Read the <strong>terms</strong> first');`, bind a fake
`TranslationProvider` that returns `strip_tags()` of its input with the entities removed, then run
`php artisan i18n:fill --locale=ro --path=<tmp>/src --lang=<tmp>/lang`. Output:
`ro: 3 added, 0 rejected` and the written values are `"[ro] Read the terms first"`,
`'next' => '[ro] Next'`, `'previous' => '[ro] Previous'`.

**Impact**: Translated strings can lose emphasis, links or the pagination arrows without any
rejection, and the loss only shows in a diff review. Reachable on the first real fill run (T021),
because `lang/en/pagination.php` already carries entities. Does not affect the placeholder clause
of SC-402.

**State**: Resolved (2026-11-16) — `TextMasker::forCatalogue()` now masks HTML tags and entities as
`⟦n⟧` tokens and `I18nFill::rejectionReason()` compares `TextMasker::markup()` multisets. Re-run
with a provider that strips tags and entities, one that drops every token, one that swaps the first
token for `<b>` and one that appends `<script>x</script>`: every markup-bearing key is rejected with
"markup tags or entities differ from the English source" and stays missing; an echoing provider
writes `'previous' => '[ro] &laquo; Previous'` and `'next' => '[ro] Next &raquo;'` verbatim.

## Finding 2 — `TextMasker` leaves several common phone, URL and email forms unmasked

**Symptom**: FR-431 requires email addresses, phone numbers and URLs inside content to be masked
before a provider call. These forms pass through unchanged:
`8 (495) 123-45-67` and `8-800-555-35-35` (Russian trunk prefix), `69 123 456` and
`373 69 123 456` (Moldovan mobile without `0` or `+`), `acme.md/careers` and `t.me/acme_hr`
(URLs without scheme or `www.`), and `ivan@почта.рф` (internationalised email). Round-trip of what
is masked is verbatim in every case tried.

**Location**: `app/Services/Translation/TextMasker.php` — the `PHONE` pattern only starts at `+<digit>`,
`0` or `(0`; the `URL` pattern requires `http(s)://` or `www.`; the `EMAIL` pattern is ASCII-only.

**Reproduction**: Run a PHP script that requires `vendor/autoload.php` and prints
`(new App\Services\Translation\TextMasker)->mask($s)->text` for each string above; each prints the
input unchanged. Over-masking is also visible but harmless — `25 000 - 35 000 MDL` masks
`000 - 35 000` and dates like `01.02.2026` are masked; both restore verbatim.

**Impact**: Contact details in vacancy text would reach the translation provider, against FR-431 and
NFR-402. No caller sends content yet, so nothing leaks today.

**State**: Resolved (2026-11-16) — `TextMasker` `PHONE` now starts at any digit, `+<digit>` or
`(<area>)` and filters ranges and dates in `isPhone()`; `URL` accepts scheme-less hosts with a path
or a known TLD; `EMAIL` accepts Unicode local parts and IDN domains. Every form listed above now
masks whole and restores byte-identical. Non-http URL schemes are still unmasked; see Finding 6.

## Finding 3 — Glossary term `Go` also matches the English verb

**Symptom**: `config/translation.php` lists `Go`, and `Glossary::pattern()` matches it as a
case-sensitive whole word, so `Go back` is sent as `⟦0⟧ back` and `Go` is restored in English inside
the Romanian or Russian result.

**Location**: `config/translation.php` `glossary` entry `'Go'`; matched by
`app/Services/Translation/Glossary.php` `pattern()`.

**Reproduction**: `(new TextMasker(new Glossary(['Go'])))->mask('Go back')->text` returns
`⟦0⟧ back`; the `i18n:fill` dry run over a source with `t("Go back")` sends `⟦0⟧ back`.

**Impact**: Any interface string or vacancy sentence starting with the verb "Go" keeps an English
word after translation, which works against SC-400 and SC-409 (no English interface strings left).
This is not a breach of FR-412 or FR-415 — the glossary is applied as specified; the term choice is
the problem. No string in `resources/js` currently contains the word `Go`.

**State**: Resolved (2026-11-16) — `config/translation.php` lists `Golang` in place of `Go`.
`mask('Go back')` now returns `Go back` with no tokens, and `Golang developer` masks `Golang`.

## Finding 4 — `i18n:check` key extraction ignores `trans()` and `trans_choice()`

**Symptom**: Keys passed to Laravel's `trans()` and `trans_choice()` helpers are not collected, so
a missing ro or ru entry used through them does not fail the check. FR-414 covers any interface
string used in the code; `research.md` §2 step 1 names only `t()`, `__()` and `@lang()`.

**Location**: `app/Services/Translation/Catalogue.php`, constant `CALL`.

**Reproduction**: In a temp source dir add a Blade file with `{{ trans('Trans helper') }}` and
`{{ trans_choice(':count job|:count jobs', 2) }}` beside `@lang('Blade lang')`, run
`php artisan i18n:check --locale=ro --path=<tmp>/src --lang=<tmp>/lang` with an empty `ro.json`: only
`Blade lang` (and the other `t`/`__` keys) are listed; the two helper keys are not.

**Impact**: A string wrapped with either helper could ship untranslated while the check stays green.
Neither helper is used in `app/`, `resources/views/` or `routes/` today.

**State**: Resolved (2026-11-16) — `Catalogue::CALL` now matches `trans` and `trans_choice`. A
fixture with `trans('Trans helper key')`, `trans_choice(':count job|:count jobs', 2)`, a spaced
`trans( "Spaced trans" , [...])`, a multi-line `trans_choice(` call and `\trans('Namespaced')` lists
all of them as missing and exits 1; `trans($dynamic)`, `trans_choice($k, 2)` and `trans('x'.$y)` are
skipped.

## Finding 5 — `i18n:fill` accepts output that dropped, duplicated or replaced a glossary or contact token

**Symptom**: After restoring tokens, the command only checks the `:name` placeholder multiset, the
markup multiset, residual `⟦n⟧` tokens and empty text. A `⟦n⟧` token that stood for a glossary term
or a masked contact can be dropped, repeated or replaced by other text and the result is still
accepted and written.

**Location**: `app/Console/Commands/I18nFill.php`, `rejectionReason()` — no comparison of the
restored glossary and contact spans with the source; `app/Services/Translation/TextMasker.php`
`unmask()` reports nothing about tokens that were absent from the provider output.

**Reproduction**: In a temp dir with a source file holding `t('Use Golang at IT-Hunt')` and
`config('translation.glossary')` as shipped, bind a fake `TranslationProvider` and run
`php artisan i18n:fill --locale=ro --path=<tmp>/src --lang=<tmp>/lang`. A provider that deletes every
`⟦n⟧` writes `"Use Golang at IT-Hunt": "[ro] Use  at"`; one that replaces `⟦0⟧` with `«` writes
`"[ro] Use « at IT-Hunt"`; one that appends a copy of the first token writes
`"[ro] Use Golang at IT-Hunt Golang"`. All three report the key as added, not rejected.

**Impact**: A machine translation can silently lose the brand name, a technology name or a contact,
so the glossary of FR-415 is applied on the way to the provider but not enforced on the way back.
Reachable on the first real fill run (T021). The same restore path, reused by content translation,
would store a translation missing a masked email, phone or URL, against FR-431's "restored verbatim
in the stored translation", unless the content caller adds its own check. Placeholder and markup
checks are unaffected, so SC-402 still holds.

**State**: Resolved (2026-11-16) — `MaskedText::tokensIntact()` compares the `⟦n⟧` multiset of the raw
provider output with the masked text, and `I18nFill::rejectionReason()` rejects on a mismatch with
"protected terms or tokens were dropped, duplicated or altered". Re-run of the reproduction above
plus `Write hr@acme.md or call +373 69 123 456`, `Apply at https://acme.md/jobs today`,
`Ask IT-Hunt about :count roles`, a Viber/Telegram link string and a literal-`⟦0⟧` string: providers
that delete every token, swap the first token for `«`, append a copy of the first token, retarget
`⟦0⟧` to `⟦1⟧`, drop the last token, invent `⟦99⟧`, space (`⟦ 0 ⟧`), zero-pad (`⟦00⟧`) or rewrite
tokens as `[0]` get every token-bearing key rejected and left missing; an echoing provider and one
that swaps two tokens' positions are accepted with every span restored verbatim.

## Finding 6 — `TextMasker` leaves URLs with schemes other than `http(s)` unmasked

**Symptom**: FR-431 requires URLs inside content to be masked before a provider call. URLs whose
scheme is not `http` or `https`, and protocol-relative URLs, pass through unchanged:
`ftp://files.acme.md/cv`, `sftp://acme.md`, `tg://resolve?domain=acme_hr`,
`viber://chat?number=%2B37369123456` (the phone number travels inside the link) and
`//cdn.acme.md/form`.

**Location**: `app/Services/Translation/TextMasker.php`, constant `URL` — the scheme branch is
`https?:\/\/|www\.`, and the scheme-less host branch refuses a host preceded by `/`, so the host part
of these URLs is not picked up either.

**Reproduction**: Run a PHP script that requires `vendor/autoload.php` and prints
`(new App\Services\Translation\TextMasker)->mask($s)->text` for
`Scrieți pe viber://chat?number=%2B37369123456 sau tg://resolve?domain=acme_hr` and
`CV la ftp://files.acme.md/cv sau //cdn.acme.md/form`; both print the input unchanged.
`viber://chat?number=37369123456` masks only the digits.

**Impact**: Contact links in vacancy text, notably Viber deep links that carry a phone number, would
reach the translation provider, against FR-431 and NFR-402. No caller sends content yet.

**State**: Resolved (2026-11-16) — `TextMasker` `URL` now accepts any RFC 3986 scheme followed by
`//` and protocol-relative `//host.tld` URLs. Both reproduction sentences now print
`Scrieți pe ⟦0⟧ sau ⟦1⟧` and `CV la ⟦0⟧ sau ⟦1⟧`, `viber://chat?number=37369123456` masks whole,
and `whatsapp://`, `git+ssh://`, `ws://`, `wss://`, `file:///`, `market://`, `msteams://` and
`slack://` links mask whole; every case restores byte-identical. `Use // as a comment`, `a//b`,
`2024//2025` and a bare `https://` stay as text.

## Finding 7 — Content that already contains a `⟦n⟧` sequence is not restored verbatim

**Symptom**: Masking numbers tokens from `⟦0⟧` without checking the input, and `unmask()` replaces
every occurrence with `strtr()`, so a literal `⟦0⟧` already present in the source is replaced by the
first masked span on restore.

**Location**: `app/Services/Translation/TextMasker.php`, `mask()` token numbering and `unmask()`.

**Reproduction**: `(new TextMasker)->mask('⟦0⟧ literal hr@acme.md')` gives text
`⟦0⟧ literal ⟦0⟧`; `unmask()` of that text returns `hr@acme.md literal hr@acme.md`.

**Impact**: Only content that itself contains the bracket characters `⟦` `⟧` is affected, which no
vacancy or catalogue string does today.

**State**: Resolved (2026-11-16) — `TextMasker::mask()` skips any token number already present as a
literal `⟦n⟧`. `mask('⟦0⟧ literal hr@acme.md')` now gives `⟦0⟧ literal ⟦1⟧` and restores verbatim;
so do `⟦1⟧ ⟦0⟧ a@b.md c@d.md`, a literal `⟦10⟧` beside twelve emails (issued `⟦0⟧`–`⟦9⟧`, `⟦11⟧`,
`⟦12⟧`), `⟦⟦0⟧⟧`, a literal after a URL path and a literal inside a tag attribute under the
catalogue masker. A provider that drops or alters the literal is rejected by
`MaskedText::tokensIntact()`.

## Finding 8 — Real catalogue completeness and live fill cannot be confirmed without a provider key

**Symptom**: `php artisan i18n:check` on the repository exits 1 with `ro: 144 missing` and
`ru: 144 missing` (per locale: 1 `ro.json` key, 3 `auth`, 2 `pagination`, 5 `passwords`, 133
`validation`). The check mechanism itself behaves as FR-414 requires, but the "0 missing" clause of
SC-401 is unmet, and SC-402 has only been exercised with fake providers, never the live driver.

**Location**: `lang/ro.json`, `lang/ru.json`, `lang/ro/`, `lang/ru/` — not yet filled; the fill is
T021, which needs `TRANSLATION_DRIVER=anthropic` and an `ANTHROPIC_API_KEY` that the local
environment does not have. The page clause of SC-401 needs the page-wrapping tasks of later phases.

**Reproduction**: `php artisan i18n:check; echo $?` from the repository root prints the two
`ERROR` lines above and `1`; the `lang/` tree hashes identically before and after.

**Impact**: SC-401 and the live half of SC-402 stay BLOCKED for Phase 2. The mechanism is verified
on temp fixtures: a fixture with six missing `ro.json` keys exits 1 and lists all six; the same
fixture after a fake fill exits 0 with `ro: complete.`

**State**: Open — blocked on a provider key for T021; the user chose to leave T021 BLOCKED.

## Finding 9 — Search empty-state suggestion is a hard-coded English string from the server

**Symptom**: On `/jobs` with no matches, the first suggestion button always reads
`Try a broader term, e.g. "developer"`, in every language. It never goes through `__()` or `t()`, so
it is not in the extracted key set: `i18n:check` lists 106 interface keys and this is not among
them, and no catalogue fill can ever translate it. FR-401 and SC-400 require every interface string
on the job search surface to switch language; FR-405 covers server-generated text on in-scope pages.

**Location**: `app/Services/Search/SemanticSearch.php`, `suggestions()` — the literal is merged into
the `suggestions` prop that `resources/js/pages/search.tsx` renders verbatim as a button label under
`t('Try:')`.

**Reproduction**: Serve the app on a throwaway SQLite copy, open `/jobs?q=zzqqxxnonexistent` in a
browser with an init script that replaces `props.translations` with a pseudo catalogue mapping every
`i18n:check` key to `⟪<locale>| <key>⟫`. All 19 interface strings on the page are wrapped and change
tag on each footer switch (en → ro → ru → en); the only unwrapped non-data text is
`text<button> "Try a broader term, e.g. \"developer\""`.

**Impact**: The job search empty state keeps one English sentence after the catalogue is filled,
so SC-400 cannot reach 100% on that surface, and the SC-401 completeness check cannot see the gap.
Diagnosed 2026-11-16 while verifying Phase 3 (User Story 1).

**State**: Resolved (2026-11-16) — `SemanticSearch::suggestions()` now builds the sentence with
`__('Try a broader term, e.g. "developer"')`; the popular technology names stay as data.
`php artisan i18n:check` now lists `ro.json  Try a broader term, e.g. "developer"` and the same for
`ru.json` (107 `ro.json` keys, up from 106), and
`test_the_search_empty_state_suggestion_is_in_the_active_language` asserts the English prop first and
the injected Romanian line after a switch. No other user-visible literal reaches a P1 page prop from
`SearchController`, `Candidate\VacancyController`, `HomePageController`, `ApplicationController` or the
auth controllers.

## Finding 10 — Auth pages carry no language control, so the live switch cannot be exercised there

**Symptom**: The six auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password/<token>`,
`/verify-email`, `/confirm-password`) render through `AuthSimpleLayout`, which has neither the footer
selector nor the header Settings popup. FR-400 defines the switch as made "via the footer selector or
Settings popup", FR-401 and SC-400 require it to hold on every auth page, and quickstart step 1 says
to repeat the switch on `/login`. On those pages there is nothing to switch with.

**Location**: `resources/js/layouts/auth/auth-simple-layout.tsx` (renders logo, title, description
and children only). Neither `tasks.md` T015 nor T019 asks for a control there, so the gap sits
between the spec's criterion and the task list.

**Reproduction**: In a browser, open each auth page and look for `button:has(svg.lucide-globe)` or
`button:has(svg.lucide-settings)` — none is present. What does hold: with ro or ru chosen elsewhere,
every auth page server-renders `<html lang="ro">` / `<html lang="ru">` and, under the pseudo
catalogue, 100% of its interface strings carry the active tag on first paint.

**Impact**: The live-switch half of SC-400 is unverifiable on six of the P1 surfaces; only the
render-in-active-language half (User Story 1 scenario 2) is met. Needs either a control in the auth
layout or a spec decision that auth pages only follow the stored choice.

**State**: Resolved (2026-11-16) — by user decision a language-only drop-up, `LanguageSelect` in
`resources/js/components/language-select.tsx` (shared with the footer, same `POST /settings/popup`),
sits below the form in `resources/js/layouts/auth/auth-simple-layout.tsx` at every width. Re-run on
all six auth pages: the chip is present at 375px and 1280px, outside the form, with accessible name
`Language`, `role="combobox"`, pointer cursor, colour-only hover (background and text colour change,
box and transform unchanged), no visible native `select` and no horizontal scroll; Enter opens it,
the listbox opens upward (`data-side="top"`, enter animation), ArrowDown + Enter posts only
`{"group":"language","value":"ro"}`, Escape closes it with no request, and Enter in the password or
email field still posts the form. Under the pseudo catalogue every switch en → ro → ru → en retags
100% of the interface strings with no document navigation, unchanged URL and scroll, and matching
`<html lang>`.

## Finding 11 — Browser Back after a live switch restores the previous page in the old language

**Symptom**: On `/jobs` in English, open a vacancy, switch the footer to Russian, then press the
browser Back button. `/jobs` is restored from Inertia history state with the old props:
`<html lang="en">`, English strings and the footer chip reading "English", although the session and
cookie say `ru`. A reload then shows `lang="ru"` and "Russian". FR-402 makes session + cookie the
source of the active language and FR-403 requires the document language to equal it after a live
switch.

**Location**: The switch round-trip in `resources/js/components/app-footer.tsx` and
`resources/js/layouts/app/popups-layout/settings.tsx` updates only the current history entry; earlier
entries keep their stored `locale`, `translations` and `settings` props, and `useDocumentLocale()` in
`resources/js/lib/i18n.ts` faithfully applies the stale `locale`.

**Reproduction**: Browser script: goto `/jobs` (en) → click the first result → footer chip →
"Russian" → `page.goBack()`. Observed
`switched {"url":"/jobs/backend-developer-php-maib","lang":"ru","chip":"Russian"}` then
`after Back {"url":"/jobs","lang":"en","h1":"Find your next IT job","chip":"English"}`; after
`page.reload()`, `{"lang":"ru","chip":"Russian"}`.

**Impact**: A user who switches language and goes back sees the previous page, its language chip
and `<html lang>` in the old language until the next server visit. Does not affect the switch on the
current page that SC-400 measures.

**State**: Resolved (2026-11-16) — `resources/js/lib/locale-sync.ts`, started from
`resources/js/app.tsx`, reloads a page restored from history whose `locale` differs from the one the
server last returned. Re-run: after a switch to ru on the vacancy, Back shows `/jobs` with
`lang="ru"` and the chip on Russian after exactly one `GET /jobs`; Forward and a second Back issue no
request; 3s idle issue none; Back/Forward without a switch issue none. A switch made in a second tab
is not seen by this tab's history entries until its next server visit, which is outside this finding.

## Finding 12 — Salary amounts are not formatted for the active language

**Symptom**: Search cards and the vacancy page render salaries as `2000 – 3200 EUR` in en, ro and
ru alike, while the result count on the same page is formatted per language (`12,345`, `12.345`,
`12 345` under a forced total). FR-403 requires numbers rendered as interface text to be formatted
for the active language; the salary string is built by interface code, including client-side
converted amounts, not shown as entered text.

**Location**: `resources/js/lib/salary-format.ts`, `formatSalaryRangeLabel()` — interpolates raw
numbers; consumed by `resources/js/lib/use-display-salary.ts` and
`resources/js/components/vacancy-salary.tsx`, which do not use `useFormat()`.

**Reproduction**: Browser script with an init hook forcing `props.meta.total = 12345` on the
`search` page, switching the footer en → ro → ru: the live region reads `12,345 jobs found`,
`12.345 jobs found`, `12 345 jobs found`; the first four-digit salary on the page reads
`2000 – 3200 EUR` each time.

**Impact**: Thousands in salaries lack the separators each language expects. Data is unaffected.

**State**: Resolved (2026-11-16) — `formatSalaryRangeLabel()` takes an optional `formatNumber`
(default `String`, so the 004 vectors are unchanged), and `useDisplaySalary()` and `VacancySalary`
pass `useFormat().number`. Re-run: search cards read `2,000 – 3,200 EUR`, `2.000 – 3.200 EUR`,
`2 000 – 3 200 EUR` in en, ro, ru; on the vacancy page in USD the primary and secondary lines read
`2.250 – 3.600 USD` / `Original 2.000 – 3.200 EUR` in ro and `2 250 – 3 600 USD` /
`Original 2 000 – 3 200 EUR` in ru, likewise in MDL; a currency switch still updates every salary
through `POST /settings/popup` with no document load. `npm test` passes 58 of 58, the SC-302 rounding
vectors among them.

## Finding 13 — A server error already on screen stays in the previous language after a live switch

**Symptom**: On `/login`, a failed sign-in shows the `auth.failed` message. Switching language with
the chip re-renders every other interface string, but the error under the email field keeps the text
of the language it was produced in. The redirect after the switch carries `errors: {}`, so the
message on screen is the form's earlier client state, not a server message in the active language.
FR-405 requires server-generated messages on in-scope pages to be in the active language, SC-400
requires 100% of interface strings to update on a switch, and quickstart step 1 names "a failed
login's error message" on `/login`.

**Location**: The `useForm()` `errors` state in `resources/js/pages/auth/login.tsx` survives the
`preserveState: true` visit made by `selectSetting()` in `resources/js/components/language-select.tsx`
(and the same call in `resources/js/layouts/app/popups-layout/settings.tsx`); nothing re-validates,
re-requests or clears the message on a language change. Every auth form that renders a server
validation or auth error through `useForm()` shares the mechanism.

**Reproduction**: Serve the app on a throwaway SQLite copy. In a browser, intercept Inertia XHR
responses and prefix `props.errors.email` with `⟪srv-<locale>⟫` whenever `props.locale` is not `en`
(this stands in for the filled catalogue, which is blocked with T021; the feature test
`test_failed_login_returns_the_auth_error_in_romanian` proves the server answers in Romanian). Fail a
sign-in in en, switch to ro, fail again, then switch to ru without resubmitting. Observed:
`en failed login: shown ["These credentials do not match our records."]`;
`after switch to ro (no resubmit): lang "ro", propsErrors {}, shown ["These credentials do not match our records."]`;
`ro failed login resubmitted: shown ["⟪srv-ro⟫ These credentials do not match our records."]`;
`after switch to ru (no resubmit): lang "ru", propsErrors {}, shown ["⟪srv-ro⟫ These credentials do not match our records."]`.

**Impact**: Once ro and ru are filled, a user who fails a sign-in and then changes language sees the
error in the old language beside a page in the new one, until the next submit. SC-400 cannot reach
100% on `/login`. Diagnosed 2026-11-16 while re-verifying Phase 3 (User Story 1) after remediation
round 1.

**State**: Resolved (2026-11-17) — `useResetErrorsOnLocaleChange(form)` in `resources/js/lib/i18n.ts`
clears a `useForm()` form's errors once per language change (layout effect, first render skipped),
applied in `resources/js/pages/auth/{login,register,forgot-password,reset-password,confirm-password}.tsx`
and `resources/js/pages/vacancy.tsx`. Re-run on a throwaway SQLite copy with the `⟪srv-<locale>⟫`
XHR-prefix stand-in for the filled catalogue: on all six forms the on-screen error is gone after
en → ro and ro → ru with no resubmit (acceptance agreed for already-shown errors: shown in the new
language or removed), typed input is preserved byte for byte, scroll delta is 0, the marker set before
the switch survives (no document load), and a resubmit returns the message prefixed with the active
locale (`IN-RO`, `IN-RU`). Opening and Escaping the language listbox, typing in a field, and a currency
switch on the vacancy page leave an error produced in the current language on screen. The forgot-password
status line and the apply success flash are gone after a switch (one-shot props), none remains in the
old language. `verify-email` has no `useForm` errors; its status line is translated client-side.

## Finding 14 — A cache-store fault inside the limit check turns the deferred follow-up into a 500

**Symptom**: Three or more visitors asking for the same uncached vacancy at the same moment make
some of their `contentTranslations` follow-ups answer `500` and log `local.ERROR: SQLSTATE[HY000]:
General error: 5 database is locked ... update "cache" set "value" = ... where "key" =
laravel_cache_content-translation:budget:<date>`. The other requests succeed. FR-425 and NFR-403
say a translation problem must never show an error page, and SC-405 says no server error is logged
for a page request. `ContentTranslator` turns provider failures into `unavailable`, but the limiter
and budget calls before the provider run unguarded.

**Location**: `app/Services/Translation/ContentTranslator.php`, `withinLimits()` — `$this->cache->increment()`,
`->add()`, `->decrement()` and the `RateLimiter` calls are not wrapped, and `translateMissing()` only
catches around `translateBatch()`. The exception reaches the Inertia deferred closure in
`app/Http/Controllers/Candidate/VacancyController.php` and `SearchController.php`. Under the local
setup the cache store is the `database` driver on SQLite with `busy_timeout` unset in
`config/database.php`, whose `incrementOrDecrement()` is a read-then-write transaction that fails
immediately when two of them overlap.

**Reproduction**: Serve the app on a throwaway SQLite copy with a locally bound fake provider and four
PHP workers. Open three sessions in `en`, each having loaded `/jobs/devops-inzhener-ru`; then send
the partial request (`X-Inertia-Partial-Component: vacancy`, `X-Inertia-Partial-Data:
contentTranslations`) from all three at once. Three runs of that: `[500, 200, 200]`, `[200, 500, 500]`,
`[500, 500, 500]` with 1, 2 and 0 provider calls; two simultaneous requests sharing one session
returned `200, 200` three times out of three. With the fake provider switched to always throw
`TranslationUnavailable`, three more runs gave `[500, 200, 500]`, `[500, 200, 200]`, `[500, 500, 200]`
(the `200`s carry `unavailable` for both fields), so SC-405's failing-provider case hits it as well.
The log held 8 `update "cache"` errors and no provider
error. In a browser, a `500` answer to that partial request makes the Inertia client open its error
`iframe` over the vacancy page (checked by fulfilling the partial request with a 500 page).

**Impact**: Two Talent visitors landing on the same uncached vacancy together can get Inertia's error
overlay on top of a page that should only have shown the original text, and each logs a server
error. Other cache stores (Redis, Postgres) fail differently, but any limiter or cache fault takes the
same unguarded path. The page request itself is unaffected.

**State**: Resolved (2026-11-17) — `ContentTranslator::translateMissing()` is now a fail-safe boundary, with
`withinLimits()`, `store()` and `lookup()` each guarded and logging a warning with the exception class
only. Re-tested on a fresh `migrate:fresh --seed` SQLite copy with `CACHE_STORE=database` and four
`php -S` workers: 3 and 6 concurrent sessions on the vacancy follow-up (6 runs each, fake provider and
always-failing provider, plus a throwing driver) and 4 concurrent sessions on the `/jobs` follow-up
(4 working-provider and 3 failing-provider runs) returned only `200`, with 0 `local.ERROR` lines; the 14 and 62 `limit check failed`
warnings (class `Illuminate\Database\QueryException`) show the lock contention still occurs and is
now absorbed. Contended fields end as `unavailable`, see Finding 17.

## Finding 15 — A follow-up that finds every field already cached sends nothing, so the page never swaps in the translation

**Symptom**: When another request stores the translation after this page was rendered but before its
follow-up runs, the follow-up finds every field cached, the controller leaves `contentTranslations` out,
and the partial response carries `contentTranslations: null`. The page keeps the original text and
two empty reserved label rows until it is reloaded, although the translation exists in
`content_translations`. FR-422 and SC-403 expect a missing translation to appear after first paint.

**Location**: `app/Http/Controllers/Candidate/VacancyController.php` (and the same shape in
`Candidate/SearchController.php`) — `$misses` is computed in the request, and the `contentTranslations`
prop is added only when it is non-empty, so the same condition is re-evaluated by the partial
reload. `resources/js/components/translated-text.tsx` then keeps `awaiting` true (the page's
`deferredProps` still names the prop) and `deferred` is null, so `resolveField()` stays `pending`.

**Reproduction**: Serve on a throwaway SQLite copy with a fake provider, `en` active, vacancy
`inginer-qa-automatizare-ro` uncached. In a browser, intercept the page's partial request, send the same
partial request from `page.request` first (the fake provider stores the title and the description),
then let the browser's own request continue. After 6s: `h1` reads `Inginer QA Automatizare`, the
article is the Romanian original, `Automatically translated from` appears 0 times and the two
`div.min-h-6` rows are empty strings. `content_translations` holds `8|title|en` and `8|description|en`.

**Impact**: A rare race (two visitors on one uncached vacancy; the window is the gap between first paint
and the follow-up), cured by a reload, with a blank 24px row left on screen. The visitor sees the
original, never a wrong text.

**State**: Resolved (2026-11-17) — `ContentTranslator::deferredProp()` keeps the prop in a partial reload that
asks for `contentTranslations`, carrying every field of the page (cache hits included; a cached page
makes 0 provider calls), and `translated-text.tsx` releases the reserved rows when the follow-up ends
without a payload (`settledAfter()`). Re-tested in a browser on a throwaway copy with a fake provider:
another request cached the rows between first paint and the follow-up, the follow-up carried both
fields, the page swapped to `[en] Inginer QA Automatizare` with two `Automatically translated from
Romanian` labels, 24px reserved rows throughout and CLS 0; the browser's own follow-up made 0 provider
calls. With the partial response rewritten to omit the prop, the two reserved rows were removed from
the DOM, the original stayed and no note appeared (CLS 0.025).

## Finding 16 — Force-deleting a company leaves its vacancies' cached translations behind

**Symptom**: `content_translations` rows are deleted by the `forceDeleted` model event of the record
that owns them. Force-deleting a `Company` removes its vacancies through the `vacancies.company_id`
foreign key (`cascadeOnDelete()`), which fires no model events, so their rows stay. A force delete
through the query builder (`Vacancy::withTrashed()->where(...)->forceDelete()`) does the same.
FR-433 requires cached translations to be deleted when the source record is permanently deleted.

**Location**: `app/Models/Concerns/HasContentTranslations.php`, `bootHasContentTranslations()` — only
`static::forceDeleted`; the table has no foreign key to its morph target
(`database/migrations/2026_11_16_000000_create_content_translations_table.php`).

**Reproduction**: On a throwaway SQLite copy with `PRAGMA foreign_keys=ON`, insert rows for
`vacancy` 6, 7, 8 and `company` 1, 3. `Vacancy::find(6)->delete()` keeps 4 rows (soft delete, correct);
`forceDelete()` on the model deletes the 4 rows of vacancy 6 and leaves vacancy 7's 4. A builder
`forceDelete()` of vacancy 8 leaves its 4 rows. `Company::find(3)->forceDelete()` removes the company
row (1 company row deleted) and both of its vacancies, yet vacancy 7's 4 rows remain.

**Impact**: The orphaned rows hold public vacancy prose only, and a stale row is never served because its
`source_hash` cannot match another record's text. No in-app path force-deletes a company or a vacancy
today (`ProfileController` force-deletes users; `Employer\VacancyController@destroy` is a soft delete),
so nothing is retained in practice.

**State**: Resolved (2026-11-17) — `Company` hooks `forceDeleting` to clear its vacancies' rows before the
cascade, and `HasContentTranslations::newEloquentBuilder()` returns `ContentTranslationOwnerBuilder`,
whose `forceDelete()` deletes the owned rows in the same transaction. Re-tested through `tinker` on a
throwaway SQLite copy with `PRAGMA foreign_keys=ON`: soft delete of vacancy 6 kept 4 rows, model
`forceDelete()` left 0, builder `forceDelete()` of vacancy 8 left 0 (and of 1, 2 left 0), and
`Company::find(3)->forceDelete()` removed the company, vacancies 3 and 7 and the `company` and
`vacancy` rows of both (rows of company 1 and vacancy 9 untouched); a company soft delete kept the rows.

## Finding 17 — Contended cache locks make a working provider's fields `unavailable` for that view

**Symptom**: With a working provider, concurrent first views of the same uncached content on the
local SQLite `database` cache store can show `Translation unavailable` on some fields although the
provider was never asked: `/jobs` follow-ups from four sessions at once returned `unavailable` for
some cards in 4 of 4 runs (e.g. `['same_language', 'translated', 'unavailable']`), and three
concurrent sessions on the vacancy follow-up returned `unavailable` for one field in 2 of 6 runs.
Nothing is stored for them, so the next view translates them. SC-403 asks that an uncached
translation appear within 5s with a working provider.

**Location**: `app/Services/Translation/ContentTranslator.php`, `withinLimits()` — a fault in the
limiter or budget call returns `false`, which `resolve()` maps to `unavailable` for that field (the
fail-closed choice made for Finding 14).

**Reproduction**: Four `php -S` workers, throwaway SQLite copy, `CACHE_STORE=database`, fake provider,
`en` active; send the `contentTranslations` partial for `/jobs` from four sessions at once on an empty
`content_translations` table. The log shows `Content translation limit check failed` warnings
(`Illuminate\Database\QueryException`, 62 over the 4 working-provider and 3 failing-provider runs) and no error.

**Impact**: Local-development store only; a stricter store (Redis, Postgres) does not take a table
lock on `increment()`. The visitor still sees the original text with the note and a reload fixes it.

**State**: Latent — fires when the cache store is the SQLite `database` driver with overlapping
first views of uncached content.

## Finding 18 — The 403 page reached from a Phase 5 action is a framework view with an English title and `lang="en"`

**Symptom**: With `ro` or `ru` active, an HR user whose company is unverified who presses Publish gets
a 403 whose body line is localised (`«R Company must be verified before publishing vacancies.»` with
the pseudo catalogue) but whose `<title>` is `Forbidden`, whose visible code heading is `403`, and
whose root element is `<html lang="en">`. The same page comes back for a stage action on another
company's application (`POST /applications/4/action` as `hr@maib.md`). SC-409 asks for 0 English
interface strings on every P2 surface and FR-403 asks for `<html lang>` to equal the active language.

**Location**: `vendor/laravel/framework/src/Illuminate/Foundation/Exceptions/views/minimal.blade.php`
and `layout.blade.php` hard-code `<html lang="en">` and call `__('Forbidden')`; the app publishes no
`resources/views/errors/403.blade.php`, and `Catalogue` never reads `vendor/`, so `i18n:check` and
`i18n:fill` never list `Forbidden`, `Not Found`, `Page Expired`, `Server Error` or `Too Many Requests`.

**Reproduction**: Scratch front controller with a pseudo `ro` catalogue (every extracted key wrapped
as `«R key»`), throwaway SQLite copy of `migrate:fresh --seed`, `hr-pending@x.md` (company
`verification_status = pending`), `ro` chosen through `POST /settings/popup`, then
`POST /employer/vacancies/12/publish`. Response `403`; extracted title `Forbidden`; body text
`403` and `«R Company must be verified before publishing vacancies.»`; `<html lang="en">`. With `en`
active the body line reads `Company must be verified before publishing vacancies.`

**Impact**: Reachable in the signed-in HR flow on every verification-gated publish. Even after the real
`ro`/`ru` fill (T038) the title stays English because the key is never extracted. The sentence the
implementer wrapped is correct; the page around it is not.

**State**: Resolved (2026-11-17) — `resources/views/errors/{minimal,401,402,403,404,419,429,500,503}.blade.php`
carry `lang="{{ str_replace('_','-',app()->getLocale()) }}"` and `__()` titles, so `Catalogue` extracts them
(`php artisan i18n:check` lists `Unauthorized`, `Payment Required`, `Forbidden`, `Not Found`, `Page Expired`,
`Too Many Requests`, `Server Error`, `Service Unavailable` as missing in ro and ru, and nothing for en);
`bootstrap/app.php` `withExceptions` resolves the language through `SetLocale::resolve()` for any
`HttpExceptionInterface`; `routes/web.php` `Route::fallback(fn () => abort(404))` sends unmatched GET/HEAD URLs
through the web group. Re-run on a throwaway SQLite copy with the pseudo catalogue: publish gate as
`hr-pending@x.md` returns 403 with `<html lang>` and `<title>` en `en`/`Forbidden`, ro `ro`/`«R Forbidden»`,
ru `ru`/`«U Forbidden»`, body line localised, for session language and for a cookie-only language; a
cookie-only guest gets 404 `lang="ro"`/`«R Not Found»` on `/nope`, `/a/b/c.js` and `/nope/`; a POST without a
token returns 419 `«R Page Expired»` in ro with session and with cookie only; scratch routes give
401/402/403/404/419/429/500/503 with the matching `«R …»` title under ro, a real throttle 429 on the eleventh
apply under ru, and a route with no session middleware at all returns its error page in en without a crash.
Accept: application/json requests keep a JSON body for 404, 419 and 500. Inertia XHR visits (publish gate,
unknown URL, missing model) return the same 403/404 HTML as before with a localised title; the Inertia modal
builds its iframe document from `createElement("html")`, so its root `lang` is empty in every language, which
is the library's behaviour, not the page's. Side effects of the fallback route are Findings 22 and 23.

## Finding 19 — The `·kw` marker on a keyword-scored pipeline badge is an unwrapped interface string

**Symptom**: On the pipeline page every applicant whose `is_ai_scored` is false shows a literal
`·kw` after the score and category, in every language. The pseudo-catalogue walk of
`/employer/vacancies/3/pipeline` in `ro`, and again in `en` after a live switch, lists
`T[SPAN.] ·kw` as the only non-data, non-brand text node on the page.

**Location**: `resources/js/pages/hr/pipeline.tsx`, `ScoreBadge()` — `{!isAi && <span aria-hidden>·kw</span>}`
is the one interface string on the P2 pages that does not go through `t()`.

**Reproduction**: Pseudo catalogue as in Finding 18; `/employer/vacancies/3/pipeline` as `hr@maib.md`
with two applications at `is_ai_scored = 0` (ids 6 and 11 in the throwaway copy); run a DOM scan for text
nodes and `title`, `aria-label`, `placeholder`, `alt` values that lack the `«` wrapper. Output with
`ro` active: `T[SPAN.] ·kw` twice, plus user data and brand names only. A static scan of every changed
P2 file with the TypeScript AST (JSX text, string attributes, `title`/`label`/`description` properties
outside `t()`) lists the same line, `ITHUNT`, `GitHub`, `LinkedIn`, `EUR/USD/MDL`, example
placeholders (`React, TypeScript`, `https://…`) and the unused `BreadcrumbEllipsis` text `More`.

**Impact**: Small, but it is the one literal that makes the wiring clause of SC-409 ("every interface
string passes through `t()`/`__()`") untrue for a P2 surface; the abbreviation also has no meaning to
an `ro` or `ru` reader.

**State**: Resolved (2026-11-17) — `ScoreBadge()` in `resources/js/pages/hr/pipeline.tsx` renders
`<span aria-hidden>{t('·kw')}</span>`, and `·kw` is an extracted key. Re-run on `/employer/vacancies/3/pipeline`
as `hr@maib.md` with the pseudo catalogue: the two keyword-scored badges read `«R ·kw»` in ro and `«U ·kw»` in
ru, both `aria-hidden="true"`; the DOM scan of the page lists only user data, numbers and punctuation as
untagged text, and no AI-scored badge carries the marker. After a live switch back to en the badge markup is
identical to the pre-change output (`100% Excellent<span aria-hidden="true">·kw</span>`, same classes and
title).

## Finding 20 — Count strings have no plural form, so `1 applicants` and `1 views` ship in English

**Symptom**: `/employer/vacancies` renders `1 applicants · 0 views` and `8 applicants · 1 views` with
`en` active; the pipeline header renders `:count applicants` the same way and the candidate rows render
`:count yrs`. Each is one catalogue key with a `:count` placeholder, so `ru` cannot take the three
Russian plural forms and `ro` cannot take its `un/o/de` forms in the same key.

**Location**: `resources/js/pages/employer/vacancies/index.tsx` (`:count applicants`, `:count views`,
`Pipeline (:count)`), `resources/js/pages/hr/pipeline.tsx` (`:count applicants · sorted by match score`,
`Notes (:count)`, `:count yrs`); `resources/js/lib/i18n.ts` `translate()` has no plural selection, and
`research.md` §1 names pluralisation only as a reason the key can differ from the English text.

**Reproduction**: Scratch server, `en` active, `hr@maib.md`, `/employer/vacancies`; read the `p.text-sm`
lines under each vacancy title.

**Impact**: Broken grammar today in English for a count of 1, and a structural limit on correct `ru`/`ro`
text once T038 fills the catalogue. Not an SC-409 criterion on its own (no English string is left over).

**State**: Open — low priority, no requirement in `spec.md` asks for plural forms.

## Finding 21 — The shared catalogue prop grows with every Phase 5 key and projects past the 30 KB budget with real Cyrillic

**Symptom**: `translations` is shared on every page. With the pseudo catalogue the 286 JSON keys
now extracted measure 16,024 bytes as UTF-8 and 18,450 bytes as transmitted (`/jobs` response, `ru`
active). The transmitted page JSON escapes non-ASCII as `\uXXXX` (the pseudo `«` arrives as `«`),
so a real Russian catalogue of the same keys costs about 6 bytes per Cyrillic character: roughly 6,000
key bytes plus about 6,000 value characters x 1.1-1.2 x 6, i.e. about 45-50 KB transmitted and about
19-20 KB if the JSON were sent as raw UTF-8. SC-408 and `contracts/ui-localization.md` cap the shared
payload at 30 KB uncompressed.

**Location**: `app/Http/Middleware/HandleInertiaRequests.php` `translations()` — one object, whole
catalogue, on every response; Inertia's JSON encoder escapes Unicode by default.

**Reproduction**: Pseudo catalogue built from the `i18n:check` list (286 JSON keys); log in, choose `ru`,
request `/jobs` with `X-Inertia: true`; `translations` has 286 keys, 16,024 bytes raw UTF-8, 18,450 bytes
as `json_encode` default output. The real figure cannot be measured: `lang/ro.json` and `lang/ru.json`
are `{}` until T038.

**Impact**: A projection, not a measurement; it only fires when the fill (T038) lands and SC-408 is
re-measured on the public pages. Either the encoder flag, per-page key scoping or a tighter key set
settles it.

**State**: Latent — fires once the real `ru` catalogue is filled and the shared prop is measured against
SC-408.

## Finding 22 — Every unmatched GET/HEAD URL now starts a session and sets two cookies

**Symptom**: `Route::fallback(fn () => abort(404))` puts unknown URLs into the web group, so a request for
`/wp-login.php`, `/nope.js`, `/build/assets/missing.css` or `/.env` answers 404 with `Set-Cookie:
XSRF-TOKEN=…` and `Set-Cookie: laravel_session=…` and, with `SESSION_DRIVER=database`, inserts one row into
`sessions`. Before the fallback route the same 404 carried no cookies and wrote nothing.

**Location**: `routes/web.php`, `Route::fallback()`; the cookies come from the web middleware group in
`bootstrap/app.php` (`StartSession`, `AddQueuedCookiesToResponse`, `VerifyCsrfToken`).

**Reproduction**: Throwaway SQLite copy served from a scratch front controller, once with the repository
routes and once with a copy of `routes/web.php` minus the fallback line. `curl -s -D - -o /dev/null
http://127.0.0.1:<port>/nope | grep -ci set-cookie` prints `2` with the fallback and `0` without. Five
`curl` requests to `/wp-login.php` took `select count(*) from sessions` from 12 to 17.

**Impact**: Scanner and bot traffic, and any hashed asset that goes missing after a deploy, each cost one
session row and a cookie pair that no browser ever returns. FR-403's 404 language needs the stored choice,
which a visitor who has never chosen does not have, so the trade-off is deliberate in the design; it is a
cost and privacy note, not a failure of SC-409.

**State**: Open — low priority; a decision for the owner (accept, or read only the `settings_language`
cookie for the 404 page and skip the session).

## Finding 23 — An unknown URL asked with POST, PUT or DELETE now answers 405 with an English framework page

**Symptom**: With the fallback route registered for GET and HEAD, `POST /nope` (also PUT and DELETE) matches
the URI but not the method and answers `405` with the Symfony page titled `An Error Occurred: Method Not
Allowed` and `<html lang="en">`, in every active language. Without the fallback it answered 404 and, for
`Accept: application/json`, `{"message":"The route nope could not be found."}`. The JSON 404 for a GET now
carries `{"message": ""}` because `abort(404)` has no text.

**Location**: `routes/web.php`, `Route::fallback()` registered for `GET|HEAD` only; the app publishes no
`resources/views/errors/405.blade.php`, and the framework has none, so `Catalogue` has no 405 key to extract.
The same page already came back for a wrong-method request to a real URL such as `POST /jobs`.

**Reproduction**: Scratch front controllers with and without the fallback line, ro session. `curl -s -o
/dev/null -w '%{http_code}' -X POST http://127.0.0.1:<port>/nope` prints `404` without and `405` with; the
405 body title is `An Error Occurred: Method Not Allowed`; `curl -s -H 'Accept: application/json'
http://127.0.0.1:<port>/nope` returns the route-not-found message without and `{"message": ""}` with.

**Impact**: Small. A stale client posting to a removed URL sees a 405 page in English instead of a 404 page
in the visitor's language, and an API consumer loses the explanatory message. Not on a P2 surface, so it
does not decide SC-409; 405 was already an unlocalised page before the fallback route.

**State**: Open — low priority; a `405.blade.php` view with `__('Method Not Allowed')`, a fallback that also
accepts the other methods, or an explicit message on the abort would settle it.

## Finding 24 — Markdown in interpolated names is rendered as formatting and links inside the stage-change email

**Symptom**: `ApplicationStageChanged` passes the vacancy title, company name, applicant name and the employer's
message to `MailMessage::line()` and `greeting()`, which Laravel renders through its markdown layer. Raw HTML is
escaped (`<script>` arrives as `&lt;script&gt;`, `javascript:` links lose their `href`), but Markdown syntax is
not: a vacancy title of `<script>alert(1)</script> **bold** [l](http://e.test)` produced `<strong>bold</strong>`
and `<a href="http://e.test">l</a>` in the HTML part, a company name of `Evil <b>Co</b> [x](http://evil.test)`
produced a live `<a href="http://evil.test">x</a>`, and an applicant name of `<img src=x onerror=1> _it_` produced
`<em>it</em>` in the greeting. The text part keeps the raw `[x](http://evil.test)` source.

**Location**: `app/Notifications/ApplicationStageChanged.php`, `toMail()` — `$params`, `$this->recipientName` and the
`strtr()` of `{vacancy}`/`{company}` into the employer message all reach `line()`/`greeting()` unescaped for Markdown.

**Reproduction**: Scratch PHPUnit file booting the repository (in-memory SQLite, array mailer): set the company name,
vacancy title and `users.name` to the strings above, HR posts `/applications/{id}/action` with `action=request_info`
and a message of `<script>alert(2)</script> [click](javascript:alert(3)) **b** {vacancy} {company}`, then read
`getHtmlBody()` of the sent message and grep `<a href`, `<strong>`, `<em>`.

**Impact**: Low to medium. No script execution. A title such as `Node_js_ Developer` or `C* / C++` would be rendered
with stray emphasis, and a company name can plant a clickable link in an email sent from the platform's address —
though the same company can already write any link into the message body, so it adds no new capability for HR; a
guest-controlled name only reaches the guest's own inbox. The email is new in this phase, so nothing regressed.

**State**: Open — low priority; escape Markdown control characters in interpolated user values (or use
`Illuminate\Mail\Markdown::parse` only on the template) before they reach `line()`.

## Finding 25 — A language chosen before sign-up or sign-in never reaches `users.locale`, so that Talent is emailed in English

**Symptom**: `users.locale` is written only by `POST /settings/popup` while authenticated. A visitor who switched to
`ro` as a guest (cookie `settings_language=ro`), registered and applied is shown `ro` in the interface and has
`applications.locale = ro`, but `users.locale` stays `null`, so `preferredLocale()` returns `en` and the stage-change
email is English. Observed: registration with `ro` active left `users.locale` `null`; `POST /forgot-password` with `ro`
active for a null-locale account queued `Reset Password Notification` untranslated, while the same request for an
account with `locale = ro` rendered the `ro` subject. Neither `RegisteredUserController` nor
`AuthenticatedSessionController` reads the active language.

**Location**: `app/Http/Controllers/Auth/RegisteredUserController.php` and `AuthenticatedSessionController.php` (no
language write); `app/Models/User.php::preferredLocale()` ignores `applications.locale` for a registered applicant.

**Reproduction**: Scratch PHPUnit file: `post('/register')` with `withSession(['language' => 'ro'])`, then
`User::where('email', ...)->value('locale')` prints `NULL`. Then `post('/forgot-password')` with `ro` active for a
`locale = null` user and read the sent subject.

**Impact**: Depends on how SC-410's "last chosen language" is read. FR-450 only mandates storing the choice when a
signed-in user changes language, FR-452 sends English for none, and quickstart step 11 switches a signed-in Talent —
all three hold. A visitor who chose `ro` once and never touched the selector after signing in does see `ro` in the UI
yet receives English email, which is an inconsistency for the owner to rule on, and which the real catalogues (T043)
will make visible.

**State**: Open — a decision for the owner (accept as written, copy the active language to `users.locale` at
registration/login when it is `null`, or fall back to `applications.locale` for a registered applicant).

## Finding 26 — `All rights reserved.` in the vendor mail layout is translated at runtime but invisible to `i18n:check`

**Symptom**: Every rendered email ends with `© <year> <app>. All rights reserved.`, produced by
`vendor/laravel/framework/src/Illuminate/Mail/resources/views/html/message.blade.php` through `__('All rights
reserved.')`. With a pseudo catalogue containing that key the line renders translated, but `php artisan i18n:check`
does not list it as missing for `ro` or `ru` and `lang/*.json` has no entry, so `i18n:fill` (T043) will not produce
one and the line stays English in Romanian and Russian emails. The email HTML also has no `lang` attribute on `<html>`
(vendor layout), and the header logo `alt` is `Laravel Logo` (vendor).

**Location**: the vendor layout (not editable) and the `i18n:check` extractor scope, which does not scan vendor views; a
published `resources/views/vendor/mail` copy using the app's own key, or a catalogue entry added by hand, would cover
it.

**Reproduction**: `php artisan i18n:check 2>&1 | grep -i 'rights'` prints nothing; `grep -c 'All rights' lang/ro.json`
prints `0`. Rendering any stage-change email with a `ro` catalogue that defines the key shows `RO«All rights
reserved.»`, and without the key shows the English text.

**Impact**: Low. One footer sentence stays English in `ro`/`ru` email after T043 unless it is added by hand. It does
not affect the locale-selection logic that SC-410 judges.

**State**: Latent — fires once the real `ro`/`ru` catalogues exist (T043); the fix is a hand entry in `lang/ro.json`
and `lang/ru.json` or a published mail layout.

## Finding 27 — With the sync queue and a failing mail transport, the HR stage action returns 500 after the stage changed

**Symptom**: `emailApplicant()` runs inside the request before the in-app notification row and the audit log are
written. `ApplicationStageChanged` is `ShouldQueue`, so with `QUEUE_CONNECTION=database` (the shipped default) a
transport fault only fails the queued job. With `QUEUE_CONNECTION=sync` and an unreachable SMTP host the exception
reaches the request: `POST /applications/{id}/action` answered 500, `applications.stage` was already `screening`, and
neither the `notifications` row nor the `audit_logs` entry for that action exists.

**Location**: `app/Http/Controllers/Hr/ApplicationActionController.php`, `store()` / `notifyCandidate()` — the email
is sent before `Notification::create()` and `AuditLog::record()`, and the stage update is not in a transaction.

**Reproduction**: Scratch PHPUnit file: `config(['mail.default' => 'smtp', 'mail.mailers.smtp.port' => 1,
'queue.default' => 'sync'])`, HR posts `action=advance` for a Talent application; the response status prints `500`
and `Application::fresh()->stage` prints `screening`.

**Impact**: Latent under the shipped queue default; before this phase the app sent no application email, so a sync
queue could not fail this request. Matters only for a deployment or test environment that sets the sync queue with a
real mail transport.

**State**: Latent — trigger: `QUEUE_CONNECTION=sync` together with a mail transport that throws; sending the email
last, or wrapping it, would remove the trigger.

## Finding 28 — The brand-red CTA fails WCAG 1.4.3 contrast, and its hover state is lower still

**Symptom**: Phase 7 re-run of axe (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) over every P1 surface in
en, ro and ru at 320, 390 and 1280 px (177 runs: home, `/jobs`, `/jobs?q=react`, the vacancy page dormant, translated,
toggled to the original and failing, jobs with translated titles, `/login` with and without a failed attempt,
`/register`, `/forgot-password`, `/reset-password/{token}`, `/confirm-password`, `/verify-email`, both footer drop-ups,
both Settings dialog tabs, the auth chip) found 144 runs with exactly one violation class: `color-contrast` on the
brand-red button, white `#fafafa` on `#fb3d46` at 3.43:1 (14 px, normal weight, 4.5:1 required). Nothing else is
reported at rest. The hover state of the same button is worse: `#fafafa` on `#fc646b` measured 2.8:1 on the `/login`
submit button while the pointer rested over it after a failed attempt.

**Location**: `Button` default variant (`bg-[var(--brand-red)]`, `text-primary-foreground`) used by the search,
sign-in, register, apply and password CTAs; the hover value is the design-rules "light-red at opacity 0.8" pairing.

**Reproduction**: `axe.run` with the tags above on `/login` in any language prints `color-contrast` with
`foreground color: #fafafa, background color: #fb3d46`; move the pointer onto the submit button and re-run for the 2.8:1
pairing.

**Impact**: SC-407 asks for zero violations. The owner accepted the 3.43:1 pairing as a documented exception, so this
phase is judged PASS-with-exception on it. The 2.8:1 hover pairing is part of the same exception class but is lower than
the figure that was accepted; it is recorded so the decision covers it explicitly.

**State**: Open — accepted exception for 3.43:1; the hover pairing is not yet explicitly accepted. A darker brand-red
token (or dark text on the red) would clear both.

## Finding 29 — HR pipeline score badges fail contrast (P2, outside SC-407)

**Symptom**: axe on `/employer/vacancies/{id}/pipeline` (HR, en and ru, 390 and 1280 px) reports `color-contrast` on three
badge classes, 4 nodes each: white on `bg-green-600` (`#00a63e`) 3.21:1, the `·kw` marker on the same badge 3.21:1, and
white on `bg-neutral-400` (`#a1a1a1`) 2.58:1, all 12 px. No other P2 page (HR dashboard, vacancy list, create/edit form,
templates, company, profile and password settings; Talent dashboard, profile, applications) reports anything beyond the
brand-red button.

**Location**: `resources/js/pages/hr/pipeline.tsx` score-badge class map (`excellent: 'bg-green-600 text-white'` and the
neutral entry).

**Reproduction**: axe with the Finding 28 tag set on `/employer/vacancies/3/pipeline` signed in as the HR user of the
seeded company.

**Impact**: Low and outside the P1 scope of SC-407. Not caused by the Phase 7 edits (the file was not touched in this
phase) and not a language effect; recorded because the Phase 7 brief asked for a one-time P2 scan.

**State**: Open — low priority; darker badge backgrounds or dark text would settle it.

## Finding 30 — The reserved label row is one line high, so a wrapping ru label shifts the page by up to 0.21 CLS

**Symptom**: `TranslatedText` reserves `min-h-6` (24 px) for the label row while a translation may still arrive, but the row
is `flex-wrap`. With Russian strings the label plus the toggle do not fit one line on a phone: measured at 12 px Inter,
"Автоматически переведено с румынского" is 250 px plus "Показать оригинал" 121 px and a 12 px gap, 383 px, against a row
358 px wide at 390 px viewport and 380 px at 412 px; the stand-in catalogue string measures 417 px. The row grows from 24
to 40 px when the translation arrives and everything below moves. With scratch Chrome at 412x823, 4x CPU and 1.6 Mbps
emulation, `/jobs/senior-react-developer-en` with ru active and the fake provider delivering after first paint gives CLS
0.210 on every one of four runs (largest shift 0.2057, row `h24->40`, description `h368->384`); ro gives 0.051 and en 0.054
(there the translated text itself is longer and the description grows 24-28 px), against 0.011-0.015 with no provider.
`/jobs` with translated titles gives 0.104-0.113 in ro, ru and en because each card grows (`h158->186` in en/ro, `158->202`
in ru: one extra title line plus the wrapped row). Lighthouse 13.6.0 mobile through the gzip front measured the same page
at CLS 0.209 (ru, first run) and 0.003 (second run): the follow-up races first paint when the server is local, so the shift
appears in some runs only. `/jobs` fake-provider runs: en 0.113 and 0, ro 0 and 0.110, ru 0.108 and 0.104.

**Location**: `resources/js/components/translated-text.tsx` — the `row` element (`min-h-6 flex-wrap`, reserved only when the
field was pending at first render), used by `resources/js/pages/vacancy.tsx` and `resources/js/pages/search.tsx`.

**Reproduction**: scratch front controller with the 1.3x pseudo catalogue and `FakeTranslationProvider`; Playwright with
`Emulation.setCPUThrottlingRate` 4 and `Network.emulateNetworkConditions` 150 ms / 1.6 Mbps at 412x823, a
`PerformanceObserver` on `layout-shift`, loading the vacancy page with `settings_language=ru`; the entry with `value` 0.2057
names `DIV.text-muted-foreground` `h24->40`. Row widths from `getBoundingClientRect` of the toggle's parent at 390 px.

**Impact**: NFR-400 requires the swap to stay under CLS 0.1 and SC-408 requires CLS < 0.1 for public P1 pages in ro and ru.
A Russian visitor on a phone with an uncached vacancy exceeds it; the already-cached case and desktop widths are not
affected. The reported Phase 7 figure of CLS 0 appears to come from runs in which the follow-up finished before first paint (the race noted above).

**State**: Resolved (2026-11-18) — `TranslatedText` now reserves the label row with invisible per-source-language sizer
copies (`aria-hidden`, text in `::after content:attr(data-text)`), stacks label and toggle structurally (`max-sm` for ro/ru,
`max-[21rem]` for en) and holds an invisible 1.3x stand-in of the original text while a translation may still arrive.
Re-test round 1 (scratch Chrome 412x823, 4x CPU, 150 ms / 1.6 Mbps, Inter web font on, fake provider with a 1500 ms delay
and a 0 ms delay, 72 runs, every one delivering the translation, 187-208 ms or more after first paint): `/jobs` vacancy
page ru 0.001 (was 0.210), ro 0.011, en 0.001; `/jobs` ru 0.003 (was 0.104-0.113), en 0.004, ro 0.061; swap-time portion
0.000 in every 1500 ms run (the 0.011 and 0.061 are font-swap shifts at about 2.2-2.6 s, before the swap at about 3.1 s).
A 1.6-2x stress text (suffix `long`) gave at most 0.017 (`/jobs` ru, 0.013 of it at swap time). Lighthouse 13.6.0 mobile,
24 runs, 0.000-0.061. The earlier CLS 0.210 reproduction no longer occurs.

## Finding 31 — The `/jobs` card list already shifts by about 0.09-0.10 CLS from the web-font swap with no translation involved

**Symptom**: With the same throttled emulation as Finding 30 and no provider, `/jobs` in en reports CLS 0.094 on every run
(one entry, `DIV.group h158->162`, at about 2.5 s, as the Google Fonts `Inter` stylesheet and `Playfair Display`
`@import`s finish and the `display=swap` font replaces the fallback). With ru the stand-in strings give 0.093 under the same
conditions, and Lighthouse showed 0.093 once in `jobs-ru-null-r2`. It is below 0.1 only by a margin of about 0.006.

**Location**: `resources/css/app.css` lines 1-2 (`@import url('https://fonts.googleapis.com/css2?...&display=swap')`) and
`resources/views/app.blade.php` (the Bunny `instrument-sans` stylesheet), both render-blocking third-party CSS; the same
cause the Phase 7 notes give for the LCP baseline of about 2 s.

**Reproduction**: `node cls.js null en /jobs 2` in the scratch folder: both runs print `CLS 0.094` with the font entries
`instrum@~410` and `css2?family=Inter@~835`.

**Impact**: Pre-existing and independent of the translation feature, but it leaves no CLS headroom on `/jobs` for the
swap of translated titles (Finding 30) and makes SC-408's CLS clause depend on font timing.

**State**: Open — pre-existing; self-hosting or preloading the fonts with a size-adjusted fallback would remove it.

## Finding 32 — Inertia's progress bar carries the invalid ARIA role `bar` while a visit is in flight

**Symptom**: axe `aria-roles` reported `Role must be one of the valid ARIA roles: bar` on
`<div class="bar" role="bar">` in two of the 177 runs, both on `/login` right after a failed sign-in (the visit was still
running); a re-scan 3 s later is clean. The element is the NProgress template that `createInertiaApp({ progress })` injects
for the duration of every visit.

**Location**: `resources/js/app.tsx` `progress: { color: '#4B5563' }` (library default markup).

**Reproduction**: post a wrong password on `/login` and run axe within 300-600 ms; `#nprogress .bar` has `role="bar"`.

**Impact**: Transient, present only for the length of a request, and absent on an idle page, so the sweep on settled pages
is unaffected. It would fail an axe run that starts mid-navigation.

**State**: Latent — fires only when a scan or a screen-reader pass lands inside a visit; `progress: false` or a custom
indicator would remove the trigger.

## Finding 33 — The 30 KB check measures the JSON prop only; the same catalogue is 31 KB inside the first-load markup, and escaping has no test

**Symptom**: At the 1.3x stand-in ratio the 308-key ru catalogue is 25,047 bytes as the `translations` member of an
Inertia JSON response (the unescaped-UTF-8 form `HandleInertiaRequests::handle()` now writes; 55,601 bytes with PHP's
default `\uXXXX` escapes), and 31,237 bytes as it appears inside the first-load `data-page="..."` attribute, because every
JSON `"` becomes `&quot;`. At 1.0x the figures are 20,815, 42,905 and 27,005; at 1.5x 26,603, 60,269 and 32,793. The
84 keys used under `components`, `layouts` and `lib` are 4.3-5.3 KB. `TranslationsPayloadSizeTest` asserts the JSON-response
figure only; no test pins that a quote, angle bracket, `&`, `</script>`, `<!--`, U+2028/2029 or emoji in a prop or catalogue
value stays inside the attribute after the `@inertia` override (verified by hand in this round: nothing broke out, the page
decoded to identical props and a vacancy title of `"><script>alert(1)</script>` rendered as text).

**Location**: `tests/Feature/TranslationsPayloadSizeTest.php` (`test_a_full_ru_catalogue_of_every_key_in_use_stays_within_the_budget`
slices the member out of the JSON body); `app/Providers/AppServiceProvider.php::boot()` (the `@inertia` directive override).

**Reproduction**: `curl` the scratch `/jobs` with the ru cookie and measure `translations` in `data-page` after
`html.unescape`, then the same member in the `X-Inertia` response; measure the escaped attribute text for the markup figure.

**Impact**: The contract and quickstart step 9 measure the prop in the page JSON, which is inside the budget with about
5.7 KB (18%) of headroom at 1.3x for the full catalogue. If the budget were read as bytes in the first response the same
catalogue would be over it. The headroom is also a shared resource: the whole catalogue is sent on every page, P2 included.

**State**: Resolved (2026-11-18) — `tests/Feature/DataPageEscapingTest.php` (4 tests) pins the escaping: a hostile
title and catalogue value (`"><script>`, `'`, `&`, `</script>`, `<!--`, U+2028/2029, emoji) leave no raw `<`, `>`, `'` or `"`
and no bare `&` in `data-page`, the attribute decodes to props identical to the XHR response, and Cyrillic and emoji stay
unescaped. Independently read and simulated outside the repo with the test's own regexes: a raw (unescaped) write gives a
non-matching attribute so the well-formed assertion fails, and dropping the `JSON_UNESCAPED_UNICODE` override leaves `\uXXXX`
in the Cyrillic fixture so that test fails, so it is not vacuous. The prop measures 25,047
bytes at the 1.3x stand-in ratio on `/jobs` and on the vacancy page (308 keys). The headroom (about 5 KB) remains a shared
resource that grows with every key; the existing size test is the guard and the markup figure (about 31 KB) is unchanged.

## Finding 34 — `scrollY` moves by up to 112 px on a live switch because of browser scroll anchoring

**Symptom**: With the footer chip in view on `/jobs` (page scrolled to 818) switching en to ro changes `window.scrollY` to
930 and ru back to 818; on the vacancy page 28 px. With `overflow-anchor: none` injected the offset stays at 818 and the first
card keeps its viewport position (-538 -> -538), so Chrome is adjusting the offset to keep the visible content still while
text above the viewport grows or shrinks (stand-in ro/ru strings change the page height by 252 and 56 px). The on-screen
content does not move.

**Location**: browser scroll anchoring; `SettingsController` redirect is called with `preserveScroll`/`preserveState` as the
contract requires.

**Reproduction**: scratch Playwright, `chip.scrollIntoViewIfNeeded()`, choose the second option, compare `scrollY`; repeat with
`html,body,*{overflow-anchor:none !important}`.

**Impact**: SC-400 reads "scroll offset within 5px". Measured by `scrollY` it is exceeded whenever the page height above the
viewport changes with the language; measured by what the visitor sees it is met. Not caused by Phase 7 and not visible.

**State**: Latent — fires only when a test or reviewer measures `scrollY` literally on a page whose height above the
viewport differs between languages; the quickstart wording "scroll offset moves <= 5px" should say which measure it means.

## Finding 35 — The web-font swap alone pushes `/jobs` past CLS 0.1 at 320 and 390 px, with no translation involved

**Symptom**: Phase 7 re-test round 1, scratch Chrome with 4x CPU and 150 ms / 1.6 Mbps emulation, Inter web font on, no
provider (the dormant `null` driver, so nothing is reserved, announced or swapped): `/jobs` reports CLS 0.135 in ru at 320x640
(3 runs, one entry at about 2.2 s, `DIV.group h186->186 y433->453`, `DIV.mt-6 grid h205->185`), 0.181 in ru, 0.132 in ro and
0.138 in en at 390x844, and 0.093-0.099 at 412x823 (the Finding 31 figure). With the Google font stylesheets blocked the same
page gives 0.000 at 320 px. With the fake provider delivering a translation at about 3.1 s the same 320 px ru run gives
0.141, 0.135 of it the same font entry at about 2.2 s and 0.000 at the swap, so the translation adds nothing; at 390 px with
the provider the cells read ru 0.081 and ro 0.096 (en 0.003), again with swap-time CLS 0.000. At 412x823 every provider run is
at most 0.061.

**Location**: `resources/css/app.css` lines 1-2 (Google Fonts `Inter` and `Playfair Display` with `display=swap`) and
`resources/views/app.blade.php` (the Bunny `instrument-sans` stylesheet) — the cause Finding 31 names, now measured at the
two narrower phone widths where `/jobs` cards wrap onto an extra line when the font changes.

**Reproduction**: `node cls2.js <port> null ru /jobs 3 0 prefix 320 640` in the scratch folder prints `CLS 0.135` with the
entry above; `FONTS=block` in front of it prints `CLS 0.000`.

**Impact**: SC-408 names mobile Lighthouse (412x823), where the translation-enabled pages measure 0.000-0.061 in 24 Lighthouse
runs and 72 Playwright runs, so the clause is met as worded. A phone narrower than that, or a viewport of 390 px, can see
the page exceed 0.1 from the font swap alone, on the page the criterion names. Not translation-attributable and not new in
this phase.

**State**: Open — pre-existing, same root cause and same remedy as Finding 31 (self-hosted or preloaded fonts with a
size-adjusted fallback); recorded because the headroom Finding 31 reported at 412 px is negative at 320 and 390 px.

## Finding 36 — A field that resolves to `same_language` or `unavailable` on a cold first view keeps its reserved blank space

**Symptom**: With a provider configured and a vacancy uncached, `TranslatedText` reserves the label row (two lines in ru and
ro) and a 1.3x invisible stand-in of the text for the whole first view, and keeps them when the follow-up resolves to
`same_language` (the detected source equals the active language) or `unavailable`. At 390 px with ru active and the fake
provider answering `source=ru` for the English vacancy `senior-react-developer-en`, the page shows an empty band of about 55
px between the title and the company line and about 50 px above the description, with no label and no toggle. A reload reads
the stored `same_language` row and renders without any gap (0 reserved rows measured).

**Location**: `resources/js/components/translated-text.tsx` — `reserved = reserveRow && !released` (released only when the
follow-up fails outright); `showRow` stays true for the reserved state.

**Reproduction**: scratch server with `FakeTranslationProvider('ru')`, `settings_language=ru`, empty `content_translations`
and `cache`, load the vacancy at 390x844, wait 4 s, screenshot; reload and compare.

**Impact**: This is the intended trade for NFR-400 (nothing moves whichever way the field resolves) and breaks no criterion:
CLS is 0.001, no text is hidden, the page is operable. The cost is a visible but small gap once per vacancy and language
for content whose detected language differs from its stored one. The `unavailable` outcome after a failing provider shows the
note inside the reserved row, so no blank band remains there; the disclosed label wrap at 320 px is covered by the same
sizers (the label and toggle sizers use the same strings as the real row), 320 px ru measured one 40 px row.

**State**: Open — low priority, a decision for the owner (accept the gap, or collapse it with a measured transition).
