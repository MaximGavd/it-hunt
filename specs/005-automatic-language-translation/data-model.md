# Phase 1 Data Model: Automatic Language Translation

Extends the 001 data model. One new table + additive nullable columns on existing tables. Field lists
indicative; finalized in migrations. Interface strings are version-controlled files under `lang/`,
not database rows.

## Extensions to existing (001) tables

### users (add)
- `locale` enum: `en` | `ro` | `ru` (nullable, default null → `en`) — last language chosen while
  signed in; written by `POST /settings/popup`, read by `preferredLocale()` for notifications
  (FR-450/452)

### applications (add — 001 already supports guests via nullable `candidate_profile_id` + `guest_*`)
- `locale` enum: `en` | `ro` | `ru` (nullable) — language active at submit time; used for guest
  application emails (FR-451)

## New tables

### content_translations
- `id`, `translatable_type` (morph: `vacancy` | `company`), `translatable_id`, `field` enum:
  `title` | `description`
- `locale` enum: `en` | `ro` | `ru` — target language
- `source_hash` (char 64, sha256 of the source field value at translation time)
- `source_locale` (string 8, detected by the provider)
- `text` (text, nullable — null when `source_locale = locale`, i.e. already in that language)
- `provider` (string — driver name), `created_at`, `updated_at`
- unique(`translatable_type`,`translatable_id`,`field`,`locale`) — one cached translation per
  record/field/language, overwritten in place when stale (FR-423)
- Index: (`translatable_type`,`translatable_id`) for batch lookup and delete-cascade

## Rules & invariants

- **Validity**: a row is served only while `source_hash` equals sha256 of the current field value;
  otherwise it is treated as missing and re-translated (FR-423, SC-404).
- **Same language**: `text = null` rows render the original unlabeled and suppress further provider
  calls for that field/locale until the source changes (FR-424).
- **Immutability**: `vacancies.title`, `vacancies.description` and `companies.description` are never
  written by translation; translations never feed embeddings, structured data, meta or Match Score
  (FR-427).
- **Allow-list**: only `vacancy.title`, `vacancy.description` and `company.description` may have rows;
  no Talent-owned model is a valid `translatable_type` (FR-430).
- **Masking**: stored `text` contains the original contacts restored verbatim — masked tokens never
  persist (FR-431).
- **GDPR**: force-deleting a vacancy or company deletes its `content_translations` rows (FR-433);
  `users.locale` and `applications.locale` are deleted with their rows by the existing 001 cascade.
