# Phase 0 Research: Automatic Language Translation

Decisions and rationale for the automatic language translation, building on 004 and the 2026-11-16
clarifications.

## 1. Catalogue format — Laravel JSON keyed by English text

**Decision**: Interface strings use Laravel's native catalogue: `lang/{en,ro,ru}.json` keyed by the
English source text (`"Find a job": "Găsește un job"`), plus the framework's PHP groups
`lang/{en,ro,ru}/{auth,passwords,validation,pagination}.php` (FR-410, FR-405). The server resolves
strings with `__()`; React reads the same active-language map, shared as an Inertia prop, through one
`t(key, replacements)` helper that interpolates `:name` placeholders and returns the key itself — the
English text — when no entry exists (FR-404). `en.json` holds only entries whose English display
differs from the key (pluralisation, context-disambiguated keys).

**Rejected**: `react-i18next` / ICU message bundles (a second catalogue the server cannot use for
validation and email text, plus a client runtime that costs bundle size against Principle II);
dotted keys like `search.filters.title` (a missing key leaks an identifier instead of falling back to
readable English, violating FR-404).

## 2. Machine-filling the catalogue — at development time, committed

**Decision**: `php artisan i18n:fill {--locale=ro,ru} {--dry-run}` populates missing entries through
the bound `TranslationProvider` and writes sorted, version-controlled files (FR-411, FR-413,
clarification 1). Rule:
1. Extract keys from literal `t('…')` / `__('…')` / `@lang('…')` calls in `resources/js` and `app`,
   and from the English PHP groups.
2. For each locale, keep every existing entry untouched; collect only missing keys (FR-411).
3. Replace each placeholder (`:count`, `:attribute`) and glossary term with an opaque token, send in
   batches of ≤ 50 strings, then restore tokens (FR-415).
4. If the placeholder multiset of the output differs from the source → discard that entry and report
   it; the key stays missing and falls back to English (FR-412).
5. Write keys sorted alphabetically so the diff shows only additions; print a summary for review.

`php artisan i18n:check` runs steps 1–2 only and exits non-zero on any missing key; a PHPUnit test
wraps it so `composer test` enforces parity (FR-414, SC-401). Locked as a test fixture with a
placeholder-dropping fake provider (SC-402).

**Rejected**: Runtime provider calls for interface strings (cost and latency on every new string,
and an outage would degrade the whole UI — violates FR-413 and NFR-403); a third-party page-translation
widget (rewrites the DOM after hydration, breaks React reconciliation, ships third-party script and
page text to an external service — fails Principles II and V).

## 3. Live switch — reuse the settings round-trip

**Decision**: Keep `POST /settings/popup` exactly as 004 left it (`preserveScroll`,
`preserveState`, `back()`). A `SetLocale` middleware resolves session → cookie → `en`, calls
`App::setLocale()`, and `HandleInertiaRequests` shares `locale` and the active-language `translations`
map, so the redirect's Inertia response carries the new catalogue and React re-renders in place
(FR-400, FR-402). A layout effect sets `document.documentElement.lang` on change; server render sets it
from `app()->getLocale()` (FR-403). Dates and numbers use `Intl` with the active locale.

**Rejected**: Shipping all three catalogues in the bundle and switching client-side only (triples the
payload against NFR-400 and leaves server validation messages in the old language — FR-405); a full
`window.location.reload()` (loses scroll and state, violating FR-400).

## 4. Content delivery — cached inline, misses deferred

**Decision**: Controllers ask `ContentTranslator::lookup()` for the page's translatable fields and
embed hits in the page props; misses are returned as an Inertia 2 deferred prop
(`contentTranslations`), resolved by `ContentTranslator::translateMissing()` in the follow-up request
with a hard timeout (FR-422, SC-403). Rule:
1. Active locale equals stored `source_locale` (same-language row) → render original, unlabeled.
2. Valid row (`source_hash` matches) → render translation with the page, label shown.
3. No valid row → render original; deferred request translates, stores, returns the text.
4. Provider null, failing, over budget, over size or timed out → deferred value `{ status:
   "unavailable" }`; original stays with the note (FR-425).

The client ignores a deferred payload whose `locale` no longer equals the active locale (rapid
toggling edge case).

**Rejected**: Calling the provider inside the page request (breaks TTFB < 500ms — plan Note on II);
a queue job plus client polling endpoint (new route, polling loop and rate-limit surface for no user
benefit over a single deferred request).

## 5. Cache validity — source hash, not observers

**Decision**: `content_translations` rows are keyed by (`translatable_type`, `translatable_id`,
`field`, `locale`) and store `source_hash = sha256(source text)`. A row is valid only while its hash
equals the hash of the current field value, so any edit — through any code path, including seeders and
tinker — makes it stale automatically; the stale row is overwritten on the next translation (FR-423,
SC-404). The provider's detected source language is stored as `source_locale`; when it equals the
target, the row stores `text = null`, preventing repeat calls (FR-424). Rows are deleted in the
source model's `forceDeleted` event (FR-433).

**Rejected**: Deleting translations from an `updated` observer only (misses writes that bypass Eloquent
events and leaves a window where a stale row is served); a `source_locale` column on `vacancies` set by
HR (an extra form field against Principle VI, and wrong for mixed-language text).

## 6. Provider abstraction, privacy and limits

**Decision**: `TranslationProvider::translate(array $texts, string $targetLocale): array` returns per
text `{ text, source_locale }` or throws; it is bound from `config/translation.php` (`driver`, `model`,
`timeout`, `max_chars`, `per_client_per_minute`, `daily_char_budget`, `glossary`) and defaults to
`NullTranslationProvider`, which always reports unavailable (NFR-403). `ContentTranslator` enforces,
in order: allow-listed model/field (`Vacancy.title`, `Vacancy.description`, `Company.description`
only — FR-430), size limit, per-client limiter (`RateLimiter`, keyed by session id), global daily
budget (counter in the cache store), then masking: `TextMasker` swaps emails, phone numbers and URLs
for `⟦n⟧` tokens and restores them after the call (FR-431, FR-432). Requests carry no cookies, user ids
or IPs (NFR-402).

**Open (plan/impl)**: Which real driver ships first (default: Anthropic Messages API driver using the
latest available model, behind the interface). Deferred — swappable behind `TranslationProvider`.

**Rejected**: Hard-wiring one vendor SDK into controllers (no fallback, untestable without network);
translating Talent-authored text for HR (sends personal data to a third party — violates FR-430 and
Principle V).

## 7. URLs and SEO — session/cookie only

**Decision**: Language is not part of the URL (clarification 4, FR-402). Crawlers carry no cookie and
receive the English interface with original content; JobPosting, Organization, Open Graph and meta
tags are always built from original fields (FR-427). No `hreflang` is emitted because no alternate URLs
exist.

**Rejected**: Locale-prefixed routes (`/ro/jobs`) with `hreflang` (touches every route, link helper,
redirect and sitemap — deferred per Principle VI, recorded as a future option); first-visit
`Accept-Language` auto-detection (contradicts the confirmed `default-language` = English token in
`docs/design-system/header-footer-spec.md` and makes cached pages vary unpredictably).

## 8. Notification language — stored per recipient

**Decision**: `SettingsController` additionally writes `users.locale` when a signed-in user changes
language; `User` implements Laravel's `HasLocalePreference`, so queued notifications render in
`preferredLocale()` without a session (FR-450). Guest applications store `applications.locale` from
`App::getLocale()` at submit time, and guest notifications are sent with `->locale($application->locale)`
(FR-451). Null → `en` (FR-452, SC-410).

**Rejected**: Reading the session at send time (queue workers have none); one language for all emails
(fails FR-450/451 for a trilingual audience).

## Remaining implementation-level questions (carried to plan/impl)
- Which provider driver ships first; default Anthropic driver, null driver as shipped config.
- Daily character budget and per-client rate (defaults 200k chars/day, 30 uncached fields/min).
- Per-entry human-review flag vs PR-diff review only (default: PR diff only); maximum description
  size sent (default 20,000 characters).
