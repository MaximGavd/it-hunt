# Data processors and sub-processors

> **Status: draft for review.** This is the register of third parties that process data on behalf
> of IT-Hunt (GDPR Art. 28 processors). It exists because the constitution (Principle V) requires a
> documented processing basis before personal data, or content that may contain it, goes to a
> third-party AI service, and because spec 005 NFR-402 requires the translation provider to be
> listed here **before a real driver is enabled**. Items marked **TO CONFIRM** are unverified and
> must be settled with the data-protection owner before production use; nothing in this file is a
> legal statement about the provider.

## Rule

**Do not enable `TRANSLATION_DRIVER=anthropic` (or any real driver) in production until the
matching entry below has been reviewed and every TO CONFIRM item is resolved.** The shipped default
is `TRANSLATION_DRIVER=null`: no request leaves the platform, pages show the original text and the
"Translation unavailable" note, and nothing here applies.

## Register

| Processor | Purpose | Enabled by | Status |
|---|---|---|---|
| Anthropic (Claude Messages API, via the `anthropic-ai/sdk` PHP package) | Machine translation of public vacancy and company text, and of developer-run interface-catalogue fills | `TRANSLATION_DRIVER=anthropic` + `ANTHROPIC_API_KEY` | Off by default. **Review pending** |

## Entry: Anthropic (translation provider, driver `anthropic`)

**Purpose.** (1) At page-view time, translate employer-published public content into the visitor's
active language (spec 005 FR-420). (2) At development time, `php artisan i18n:fill` translates the
English interface strings into ro/ru for review in a pull request (FR-411–413); the runtime never
calls a provider for interface strings.

**Code.** `app/Services/Translation/AnthropicTranslationProvider.php`, bound in
`App\Providers\AppServiceProvider` from `config/translation.php`. All page-view calls go through
`ContentTranslator`, the single owner of the allow-list, size limit, rate limits, masking and
fallback.

### What is sent

- Only the allow-listed fields: `Vacancy.title`, `Vacancy.description`, `Company.description`
  (FR-430). These are employer-published, publicly visible texts.
- Email addresses, phone numbers and URLs inside that text are replaced by opaque `⟦n⟧` tokens
  before the call and restored verbatim afterwards (FR-431, `TextMasker`). Brand and technology names
  from the glossary are tokenised the same way so they stay untranslated (FR-415).
- The target language and a fixed system prompt (the instruction text in
  `AnthropicTranslationProvider::systemPrompt()`).
- For `i18n:fill` only: the English interface strings, with `:placeholders` and markup tokenised.
  These are product text, not user data.

### What is never sent

- Talent data of any kind: profiles, resumes, cover notes, application notes, messages, skills,
  names, application or interview data (FR-430, SC-406).
- User identifiers: user id, application id, vacancy or company id, session id, account email.
- Contact details found inside content: emails, phone numbers and URLs (masked, see above).
- Cookies, session or CSRF tokens, request headers of the visitor, and the visitor's IP address or
  user agent. The provider call is made by the application server, so the provider sees the server's
  egress address and the API key, not the visitor's (NFR-402).
- HR/Employer editor content as an editing surface: editors always show and save originals;
  translations are never written back to vacancy or company fields (FR-427).

The captured-payload privacy test (`tests/Feature/TranslationPrivacyTest.php`, SC-406) asserts this
boundary against a fake provider.

### Limits applied before anything is sent

Texts above `TRANSLATION_MAX_CHARS` (default 20 000) are not sent. Page-view calls are limited per
client (`TRANSLATION_PER_CLIENT_PER_MINUTE`, default 30; the key is the session id and stays local) and
by a global daily character budget (`TRANSLATION_DAILY_CHAR_BUDGET`, default 200 000). When any limit,
timeout or error occurs the original text is shown (FR-425, NFR-403).

### Retention and storage on our side

- Translations are stored in the `content_translations` table (record, field, language,
  `source_hash`, detected source language, translated text, driver name). Contacts are restored
  before storing; masked tokens never persist.
- A row is valid only while its `source_hash` matches the current source text; editing the source
  makes it unusable and it is overwritten on the next translation (FR-423).
- Rows are deleted when their vacancy or company is permanently deleted (FR-433).
- The application keeps no other copy of provider requests or responses. Provider failures are logged
  by class name only, without the text.

### Provider-side terms (to be completed before production)

| Item | Value |
|---|---|
| Legal entity and contract | **TO CONFIRM** (commercial terms / data-processing addendum in place?) |
| Processing region and international transfer mechanism (SCCs or equivalent) for a Moldova/EU data subject | **TO CONFIRM** |
| Provider-side retention of API inputs and outputs, and any zero-data-retention arrangement | **TO CONFIRM** |
| Use of API inputs/outputs for model training | **TO CONFIRM** |
| Sub-processors of the provider and how changes are notified | **TO CONFIRM** |
| Breach-notification commitments | **TO CONFIRM** |
| Lawful basis and privacy-notice wording for sending public vacancy text to this processor | **TO CONFIRM** |
| Whether employer-authored text may contain a person's name (for example a recruiter signature) that masking does not remove, and whether that is acceptable for public content | **TO CONFIRM** |
| Data-protection owner who signs off this entry | **TO CONFIRM** |

### Review checklist before enabling in production

1. Every TO CONFIRM row above is filled in and the provider's current terms were read for each.
2. The public privacy notice lists the provider, the purpose and the transfer mechanism.
3. `TranslationPrivacyTest` passes on the release candidate.
4. `TRANSLATION_DRIVER`, `ANTHROPIC_API_KEY`, `TRANSLATION_MAX_CHARS`, the rate limit and the daily
   budget are set deliberately for production (the budget is the cost and exposure ceiling).
5. This file's status table is changed from "Review pending" to "Approved" with the date and reviewer.

## Changing the entry

Adding another translation driver, widening the allow-list (for example another content field), or
sending any new category of data is a change to this register and to NFR-402/FR-430 in the spec. Update
this file in the same change.
