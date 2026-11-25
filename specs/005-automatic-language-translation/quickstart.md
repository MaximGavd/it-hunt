# Quickstart: Automatic Language Translation (local dev & verification)

## Prerequisites

Same as 004 (PHP 8.4, Composer, Node, Postgres+pgvector or SQLite). Additionally:

- `config/translation.php` with `TRANSLATION_DRIVER` set in `.env` (`null` by default; a real driver
  plus its API key to exercise steps 3–5 and 7).
- Queue worker running (queued notifications for step 11).

## Setup (on top of 004 setup)

```bash
php artisan migrate                 # + content_translations table
                                    # + users.locale / applications.locale columns
php artisan db:seed                 # demo: vacancies written in en, ro and ru
php artisan i18n:check              # must exit 0 with the committed ro/ru catalogues
```

## Run

```bash
composer dev                        # serve + queue:listen + pail + vite
```

## Verify (maps to Success Criteria)

1. **Live interface switch (SC-400)** — As a guest on `/jobs`, scroll half-way and switch the footer
   language en → ro → ru; confirm every interface string changes each time with no browser reload,
   the scroll offset moves ≤ 5px, and `document.documentElement.lang` matches. Repeat on `/`, a
   vacancy page and `/login` (including a failed login's error message).
2. **Catalogue completeness (SC-401)** — Run `php artisan i18n:check` and `composer test`; confirm 0
   missing keys. Browse the P1 pages in ro and ru and confirm no raw key or `:placeholder` is visible.
3. **Fill command safety (SC-402)** — Hand-edit one existing `lang/ro.json` value, add a new
   `t(':count vacancies')` call, run `php artisan i18n:fill --locale=ro`; confirm the hand-edited value
   is unchanged, the new entry exists with `:count` intact, and the PHPUnit placeholder-mismatch test
   passes.
4. **Automatic content translation (SC-403)** — With a real driver, set English and open a vacancy
   seeded in Romanian; confirm the Romanian original is visible at first paint, the English
   translation with "Automatically translated from Romanian" appears within 5s, "Show original"
   toggles without a request, and a reload renders the translation with the page and 0 provider calls
   (Pail log).
5. **Edit invalidation (SC-404)** — As HR, change that vacancy's description; as Talent in English,
   reopen it; confirm the translation reflects the new text and the `content_translations` row has a
   new `source_hash`.
6. **Provider fallback (SC-405)** — Set `TRANSLATION_DRIVER=null` (or point the driver at an invalid
   key); browse `/`, `/jobs` and a vacancy in ro and ru; confirm every page renders, originals show
   with "Translation unavailable", and no 5xx appears in Pail.
7. **Privacy boundary (SC-406)** — Run the privacy feature test that captures provider payloads with a
   fake driver over a vacancy containing an email, a phone number and a URL, and an application with a
   cover note; confirm 0 payloads contain Talent data, identifiers, emails or phones, and the stored
   translation contains the original contacts verbatim.
8. **Accessibility (SC-407)** — Run axe on the P1 surfaces in ro and ru; confirm zero WCAG 2.2 AA
   violations; tab to "Show original", toggle it with Enter/Space, and confirm `aria-pressed` and the
   original's `lang` attribute.
9. **Performance (SC-408)** — Lighthouse `/jobs` and a vacancy page (mobile) with ro active; confirm
   LCP < 2.0s and CLS < 0.1 with content translation arriving after first paint, and the
   `translations` prop ≤ 30 KB in the page JSON.
10. **Signed-in surfaces (SC-409)** — Sign in as Talent and as HR with ru active; walk profile,
   applications, dashboard, settings, company, vacancy list/form, pipeline and templates; confirm no
   English interface strings remain, user-entered values are unchanged, and the vacancy editor shows
   the original text.
11. **Email language (SC-410)** — Switch a signed-in Talent to ro, trigger a stage change on their
   application, and confirm a Romanian email in the mail log; apply as a guest with ru active, trigger
   a stage change, and confirm a Russian email; confirm a recipient with no stored locale gets English.
