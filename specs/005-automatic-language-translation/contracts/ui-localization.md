# Contract: UI Localization

## Shared Inertia props (every page — no standalone endpoint) (FR-402, FR-410)
```json
{
  "settings": { "language": "ro", "currency": "EUR" },
  "locale": "ro",
  "translations": { "Find a job": "Găsește un job", ":count vacancies": ":count posturi vacante" }
}
```
- `locale` MUST equal `settings.language` and `app()->getLocale()` for the request; resolution order
  is session → `settings_language` cookie → `en`, applied by `SetLocale` before controllers run
  (FR-402).
- `translations` MUST contain only the active language's JSON catalogue (empty object for `en`
  unless `en.json` holds overrides) and stay ≤ 30 KB uncompressed for P1 surfaces (NFR-400, SC-408).

## POST /settings/popup  (auth: none) — change language (owned by header-footer-spec)
**Body**: `{ "group": "language", "value": "en" | "ro" | "ru" }`
**Response**: `302 back()` → Inertia re-render with new `locale` + `translations`
Unchanged validation and session + 1-year cookie storage; callers MUST keep `preserveScroll` and
`preserveState` (FR-400). When authenticated, additionally sets `users.locale` (FR-450).

## Client lookup rules (resources/js/lib/i18n.ts)
- `t(key, replacements?)` returns `translations[key]` when present, else `key` (English) — never an
  empty string, never an undefined (FR-404).
- `:name` placeholders are replaced from `replacements`; an unreplaced placeholder MUST be rendered as
  an empty string and logged in development, never shown (FR-404, SC-401).
- On `locale` change the client sets `document.documentElement.lang` and formats dates/numbers with
  `Intl` for that locale (FR-403).

## Artisan commands (development time — not routes)
`php artisan i18n:fill {--locale=ro,ru} {--dry-run}` — adds only missing keys via the bound
`TranslationProvider`, never overwrites, rejects placeholder mismatches, writes sorted files
(FR-411–413, FR-415, SC-402).
`php artisan i18n:check` — exits non-zero listing any key used in `resources/js` or `app` that is
missing from `lang/ro.json`, `lang/ru.json` or a ro/ru PHP group; wrapped by a PHPUnit test (FR-414,
SC-401).
