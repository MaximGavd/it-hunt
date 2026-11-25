# Contract: Content Translation

## GET /jobs/{vacancy:slug}  (auth: none) — vacancy detail (Inertia props)
```json
{
  "vacancy": { "id": 42, "slug": "senior-react-developer", "title": "Dezvoltator React Senior",
    "description": "…original…" },
  "translated": {
    "title": { "status": "translated", "text": "Senior React Developer", "source_locale": "ro" },
    "description": null
  },
  "contentTranslations": "deferred"
}
```
- `vacancy.*` fields are ALWAYS the originals; `translated` carries cache hits only and never blocks
  the response on a provider call (FR-422, FR-427).
- A `null` entry in `translated` means "not cached"; it is resolved by the deferred
  `contentTranslations` prop in the follow-up request (FR-422, SC-403).

## GET /jobs  (auth: none) — search results (Inertia props)
**Query**: unchanged from 001/004 (`q`, filters, `page`)
```json
{
  "results": [ { "id": 42, "slug": "senior-react-developer", "title": "Dezvoltator React Senior",
    "translated": { "title": { "status": "same_language", "text": null, "source_locale": "en" } } } ],
  "contentTranslations": "deferred"
}
```
- Only `title` is translated on result cards; one deferred request batches all uncached titles on
  the page (FR-420, FR-432).

## Deferred prop contentTranslations (follow-up Inertia partial request)
```json
{
  "locale": "en",
  "items": {
    "vacancy:42:description": { "status": "translated", "text": "…", "source_locale": "ro" },
    "vacancy:57:title": { "status": "unavailable", "text": null, "source_locale": null }
  }
}
```
- `status` is `translated` | `same_language` | `unavailable`; `unavailable` covers null driver,
  provider error, timeout, size over `max_chars`, per-client limit and daily budget (FR-425, FR-432,
  SC-405).
- The client MUST discard the payload when `locale` differs from the current active locale.
- Every `translated` value is stored in `content_translations` with the current `source_hash` before
  it is returned (FR-423/424).

## Display rules (TranslatedText component)
A `translated` field renders the translation with the label "Automatically translated from
{language}" and a toggle button "Show original" / "Show translation" (`aria-pressed`), switching
without a request; the original text carries `lang="{source_locale}"`; arrival of a deferred
translation is announced in a polite live region; `unavailable` renders the original plus the note
"Translation unavailable" (FR-421, FR-425, NFR-401, SC-407).

## Privacy & provider boundary
Only `vacancy.title`, `vacancy.description` and `company.description` are sendable; emails, phone
numbers and URLs are masked before and restored after the call; no user id, cookie or IP is
forwarded. HR editors (`employer/vacancies/*`) receive originals only (FR-427, FR-430/431, SC-406).
