# Implementation Plan: Automatic Language Translation (Talent & HR)

**Branch**: `005-automatic-language-translation` | **Date**: 2026-11-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/005-automatic-language-translation/spec.md` (clarified 2026-11-16)

## Summary

Automatic Language Translation makes the existing en/ro/ru selector work for **Talent** and
**HR/Employer**: a `SetLocale` middleware applies the stored choice to every request; the active
language's catalogue is shared to React as an Inertia prop and read through one `t()` helper, so the
existing `POST /settings/popup` (already `preserveScroll` + `preserveState`) re-renders the page in
place; an `i18n:fill` artisan command machine-translates missing ro/ru catalogue keys into committed
JSON/PHP files; and a `ContentTranslator` service translates vacancy (and company) prose on demand
through a provider-agnostic `TranslationProvider`, caching results in a new `content_translations`
table, serving cache hits with the page and misses through an Inertia deferred prop. It reuses the
004 settings plumbing, the 001 `config/ai.php` provider convention and its graceful-degradation rule,
and extends rather than duplicates them. Per clarifications: catalogue machine-generated and
committed; content translated on demand and cached; public surfaces P1, signed-in P2, emails P3;
session/cookie storage with unchanged URLs.

## Technical Context

**Language/Version**: PHP 8.4 (Laravel 12), TypeScript 5.7 / React 19 (Inertia 2).

**Primary Dependencies** (added on top of 004): Laravel's JSON + PHP translation loader (no new
package), `SetLocale` middleware, `TranslationProvider` interface with `NullTranslationProvider`
(default) and one HTTP driver, `ContentTranslator` service + `TextMasker`, `i18n:fill` and
`i18n:check` artisan commands, Inertia 2 deferred props, a client `useT()` hook /
`resources/js/lib/i18n.ts`, and the browser `Intl` API for dates and numbers.

**Storage**: PostgreSQL 16 + `pgvector` (prod) / SQLite (dev) as in 001. New table:
`content_translations`, plus extensions to `users` (`locale`) and `applications` (`locale`). Catalogue
lives in version-controlled `lang/` files, not the database. No Redis requirement; the table is the
translation cache.

**Testing**: PHPUnit through `composer test` (middleware, catalogue parity, `ContentTranslator`
cache/invalidation/fallback with a fake provider, masking, privacy allow-list, notifications locale);
Vitest through `npm test` for `t()` fallback and interpolation; TypeScript through `npm run types`;
formatting through `npm run format:check`; read-only ESLint through `npx eslint .`; `npm run build`
for frontend integration; manual quickstart for live switch, Lighthouse and axe.

**Target Platform**: Linux server + queue worker; mobile-first responsive web.

**Project Type**: Web application (Laravel monolith + Inertia/React), extending 004.

**Performance Goals**: This feature's own targets are a ≤ 30 KB uncompressed active-language catalogue
prop, zero provider calls on the request that renders a page, and uncached content translation within
5s in a deferred request. **Public vacancy and search pages still meet the stricter 001/constitution
budget of LCP < 2.0s and TTFB < 500ms** (see Constitution Check). Content translation never blocks
initial render (FR-422).

**Constraints**: WCAG 2.2 AA (NFR-401); GDPR — no Talent data to the provider (FR-430, NFR-402);
machine output always labeled (NFR-403); originals never mutated (FR-427).

**Scale/Scope**: Inherits 001 scale (~10k vacancies, ~50k profiles); 3 languages; ~11 P1 screens
(header, footer, popup, home, search, vacancy detail, 6 auth pages), ~10 P2 screens, ~5 email templates.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How this plan satisfies it | Status |
|-----------|----------------------------|--------|
| I. AI-First Matching | Matching and embeddings untouched; translations never feed embeddings or Match Score (FR-427). Machine translation degrades to original text exactly as AI matching degrades to `FallbackMatcher` (FR-425, NFR-403). | PASS |
| II. Performance | Catalogue pre-built at dev time, only the active language shared; cache hits rendered server-side; misses via deferred prop after first paint; layout reserved to keep CLS (NFR-400). | PASS (see note) |
| III. Candidate-First & Free | Guests get full translation with no account; works on mobile via the header Settings popup (FR-402). | PASS |
| IV. Accessibility | `<html lang>` and `lang` on original-text fragments, keyboard toggle with pressed state, polite live announcement; axe in ro/ru (NFR-401, WCAG 2.2 AA). | PASS |
| V. Security/Privacy/Trust | Allow-list of sendable content, masking of contacts, no identifiers to provider, per-client rate limit + daily budget, null driver by default (FR-430–433, NFR-402). | PASS |
| VI. Radical Simplicity | No i18n package, one helper, one service, one table; no locale URLs (clarification 4); review via PR diff, no translation-management UI. | PASS |
| VII. SEO & Discoverability | JobPosting/Organization data and meta still built from original fields (FR-427); URLs and canonicals unchanged. Only the cookie-less (English UI, original content) rendering is indexed. | PASS (see note) |

**Note on II**: The spec allows an uncached content translation up to 5s (SC-403), but the
constitution mandates LCP < 2.0s and TTFB < 500ms for public pages. Resolution: **the page request
never calls the provider** — it renders the original and any cached translation; the 5s figure
applies only to the Inertia deferred follow-up request, after first paint. No constitutional
deviation.

**Note on VII**: Clarification 4 chose session/cookie storage, so ro/ru renderings have no URLs of
their own and are not separately indexable (no `hreflang`). Resolution: **public pages remain fully
discoverable in their default rendering**, structured data stays valid and original-language, and
nothing previously indexable is lost; locale-prefixed URLs are a recorded future option (research.md
§7). No constitutional deviation.

## Project Structure

### Documentation (this feature)

```text
specs/005-automatic-language-translation/
├── plan.md                      # This file
├── research.md                  # Phase 0: decisions (catalogue format, fill command, delivery, cache, provider, privacy, URLs)
├── data-model.md                # Phase 1: content_translations + locale columns on users/applications
├── quickstart.md                # Phase 1: run & verify this feature locally
├── contracts/                   # Phase 1: API contracts
│   ├── ui-localization.md       #   locale resolution, shared props, catalogue rules, i18n commands
│   └── content-translation.md   #   translated-content props, deferred delivery, cache, fallback, privacy
└── tasks.md                     # Phase 2: task breakdown — every checkbox unchecked
```

### Source Code (repository root) — additions to the 004 layout

```text
app/
├── Console/Commands/          # + I18nFill (i18n:fill), I18nCheck (i18n:check)
├── Http/
│   ├── Middleware/            # + SetLocale; HandleInertiaRequests shares locale + translations
│   └── Controllers/
│       ├── SettingsController.php   # language change also writes users.locale when signed in
│       ├── Candidate/         # SearchController, VacancyController: translated-content props
│       └── Candidate/ApplicationController.php  # records applications.locale
├── Models/                    # + ContentTranslation; User implements HasLocalePreference
├── Services/
│   └── Translation/           # TranslationProvider, NullTranslationProvider, <Driver>Provider,
│                              # ContentTranslator (SINGLE owner of cache + fallback), TextMasker, Glossary
└── Notifications/             # existing/new notifications honour recipient locale

lang/                          # + en.json, ro.json, ru.json; en/ ro/ ru/ {auth,passwords,validation,pagination}.php
config/                        # + config/translation.php (driver, model, timeout, max_chars, budgets, glossary)

resources/js/
├── lib/i18n.ts                # t() / useT(): lookup, :placeholder interpolation, English fallback
├── components/                # + TranslatedText (label, toggle, lang attribute, live region)
├── components/app-footer.tsx, layouts/app/popups-layout/settings.tsx   # strings via t()
└── pages/                     # home, search, vacancy, auth/* (P1); candidate/*, employer/*, hr/*, dashboard, settings/* (P2)

resources/views/app.blade.php  # <html lang> from app()->getLocale()
tests/                         # Feature: SetLocale, catalogue parity, ContentTranslator, privacy, notifications
```

**Structure Decision**: Extend the 004 monolith. `ContentTranslator` is the single owner of the
cache lookup, staleness check, masking, budget and fallback (FR-423/425/431/432), consumed by the
search and vacancy controllers; nothing else calls a `TranslationProvider` at runtime. The provider is
bound in `AppServiceProvider` from `config/translation.php`, defaulting to `NullTranslationProvider`,
mirroring how `AiMatchingService` defaults to `FallbackMatcher`. The `i18n:fill` command reuses the
same provider binding at development time only (FR-413).

**Canonical terminology**: The spec/UI actor term is **Talent** (never "Candidate") — it is what
this feature's screens, contracts (`auth: talent`), and requirement text use. Persistence names are
unchanged: the table stays `candidate_profiles` and the foreign key stays `candidate_profile_id`,
carried over from 001. No table, column, or namespace rename is implied by the terminology —
`app/Http/Controllers/Candidate/` keeps its path, and catalogue keys are English UI text, not entity
names; only user-facing and spec language says Talent.

## Complexity Tracking

| Decision | Why Needed | Simpler Alternative Rejected Because |
|----------|------------|--------------------------------------|
| `content_translations` cache table | Repeat views must cost 0 provider calls and edits must invalidate (FR-423, SC-403/404). | Laravel cache store only — evictable, no `source_hash` audit, cannot be cascaded on delete (FR-433). |
| Deferred prop for cache misses | First paint must never wait on the provider (FR-422, Note on II). | Translating inside the page request breaks TTFB < 500ms; a polling JSON endpoint adds a route, client loop and rate-limit surface. |
| `TextMasker` around provider calls | Contacts in vacancy text must not leave the platform (FR-431, Principle V). | Sending raw text — violates PII minimization; stripping contacts — loses information from the translation. |
| `i18n:check` parity gate | Missing keys would silently ship English fragments (FR-414, SC-401). | Relying on runtime fallback alone — hides gaps until a user reports them. |

> Deliberately deferred (clarification 4): locale-prefixed URLs, `hreflang` and a sitemap per
> language — a large routing change with SEO upside but no user-facing benefit for this release, kept
> out per Principle VI.
