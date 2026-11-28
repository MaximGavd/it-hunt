# Feature Specification: Automatic Language Translation (Talent & HR)

**Feature Branch**: `005-automatic-language-translation`

**Created**: 2026-11-16

**Status**: Draft

**Input**: Conversation request to make the existing language switch actually translate the site,
automatically, into the chosen language (English, Romanian, Russian).

**Relationship to 004**: This feature gives meaning to the language half of the header/footer
settings control defined in `docs/design-system/header-footer-spec.md` and
`docs/design-system/footer-selectors-spec.md`, whose currency half 004 made live. Where they overlap
(the selector UI, the `POST /settings/popup` storage, the shared `settings` prop), those documents
and 004 remain the authority; this spec is the detailed authority for what changes on screen when the
language changes. Shared entities extend the 001/002 data model rather than duplicating it.

## Overview

Today a visitor can pick English, Romanian, or Russian in the footer or Settings popup, the choice is
stored, and nothing on screen changes. **Talent** (guests and signed-in) choose a language and every
piece of interface text on the page — navigation, buttons, labels, headings, empty states, error
messages — switches to it immediately, without a browser reload. Vacancy text written by employers is
**automatically translated** into the chosen language the first time it is viewed, clearly labeled as
machine-translated, with a one-click way to read the original. **HR/Employer** users get the same
interface translation across their dashboard, always edit their own content in the original language,
and never have Talent data sent to a translation service. Romanian and Russian interface text is
machine-generated ahead of time and committed for review, so switching costs nothing at runtime.

## Clarifications

### Session 2026-11-16

- Q: How should UI text (buttons, labels, headings, nav, footer) get its Romanian/Russian translations? → A: Machine-generate + commit — UI strings are extracted into en/ro/ru translation catalogues shared to React; a command machine-translates missing ro/ru keys through the configured provider, and the output is committed and reviewable. Switching is instant with no runtime translation cost.
- Q: Should user-generated content (vacancy titles/descriptions, company "about" text) also be translated? → A: Yes, on demand and cached — machine-translated the first time a record is viewed in another language, cached per record/field/language, invalidated on edit, labeled "Automatically translated" with a "Show original" toggle; falls back to the original when the provider is unavailable.
- Q: Which surfaces must be translated in this spec? → A: Public first, the rest later — P1: header, footer, Settings popup, home, job search, vacancy detail, auth pages; P2: Talent profile/applications and the HR/Employer dashboard; P3: emails and notifications.
- Q: How should the active language be reflected in URLs? → A: Session/cookie only — keep the existing session + 1-year cookie storage, URLs stay unchanged, `<html lang>` reflects the active language, switching re-renders in place without reload; search engines index the default-language rendering only.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Interface switches language instantly (Priority: P1)

A guest on the job search page opens the footer language selector and picks Romanian. The header,
footer, Settings popup, filters, result-card labels, buttons, and empty states re-render in Romanian
in the same interaction; the tab never reloads and the scroll position stays put. The same holds on
home, vacancy detail, and the auth pages, and the choice persists on the next visit.

**Why this priority**: The control already exists and visibly does nothing; that is a broken promise
on every public page, and every later story depends on the catalogue this story establishes.

**Independent Test**: With the ro catalogue present, open `/jobs`, scroll half-way, switch the footer
language to Romanian, and confirm every interface string is Romanian, `<html lang="ro">` is set, the
URL is unchanged, and the scroll offset is preserved.

**Acceptance Scenarios**:

1. **Given** a guest on `/jobs` with English active, **When** they select Russian in the footer,
   **Then** all interface text on the page is Russian without a browser reload and the footer chip
   reads "Russian" in Russian.
2. **Given** Romanian is active, **When** the guest navigates to a vacancy and then to the login
   page, **Then** both pages render in Romanian on first paint, including server validation errors
   on a failed login.
3. **Given** a string with no Romanian entry yet, **When** the page renders in Romanian, **Then**
   that string appears in English — never as a raw key or an empty label.
4. **Given** a visitor with no stored choice, **When** they open any page, **Then** the interface is
   English (the `default-language` token).

---

### User Story 2 - Vacancy content is translated automatically (Priority: P1)

A Talent user with Russian active opens a vacancy that the employer wrote in Romanian. The page
appears immediately with the original text; within moments the title and description are replaced by
a Russian translation marked "Automatically translated", with a "Show original" control beside it.
Search result titles behave the same way. A second visitor reading the same vacancy in Russian gets
the translation immediately, with no wait.

**Why this priority**: In a trilingual market much of the job content is written in only one of the
three languages; translating the interface but not the vacancy leaves the most important text
unreadable for part of the audience.

**Independent Test**: Seed one vacancy written in Romanian, configure a working provider, set the
language to English, open the vacancy, and confirm: original at first paint, English translation
with the label afterwards, "Show original" restores the Romanian text, and a reload shows the
English translation immediately with zero provider calls.

**Acceptance Scenarios**:

1. **Given** a vacancy written in Romanian and English active, **When** Talent opens it for the
   first time, **Then** the original renders at first paint and the translated title and
   description replace it once ready, labeled "Automatically translated".
2. **Given** a translated description, **When** Talent activates "Show original", **Then** the
   original text is shown without a reload and the control becomes "Show translation".
3. **Given** a vacancy already written in the active language, **When** it is viewed, **Then** no
   label is shown and no translation is requested.
4. **Given** HR edits the vacancy description, **When** a Talent user next views it in another
   language, **Then** the translation reflects the new text — the old translation is never shown.
5. **Given** the translation provider is down or not configured, **When** Talent views a vacancy in
   another language, **Then** the page works normally, shows the original text, and shows a short
   "Translation unavailable" note.

---

### User Story 3 - Signed-in areas follow the language (Priority: P2)

A signed-in Talent user's profile and applications pages, and an HR user's company, vacancy list,
vacancy form, pipeline, response templates, dashboard and account settings pages, all render their
interface — labels, buttons, statuses, validation and flash messages — in the chosen language. Values
people typed (skills, names, notes, templates, vacancy text in the editor) are never altered.

**Why this priority**: Signed-in users are fewer than public visitors and can work in English in the
interim; the public journey ships first.

**Independent Test**: Sign in as HR with Russian active, open the vacancy form, submit it empty, and
confirm labels, buttons and validation errors are Russian while the existing vacancy text in the
editor is untouched.

**Acceptance Scenarios**:

1. **Given** Romanian active, **When** HR opens the pipeline, **Then** stage names, filter labels and
   action buttons are Romanian; applicant names, notes and resume text are unchanged.
2. **Given** HR opens a vacancy in the editor while Russian is active, **When** the form loads,
   **Then** the title and description fields contain the original text, never a translation.
3. **Given** a Talent user saving their profile with an invalid field, **When** validation fails,
   **Then** the error message is in the active language.

---

### User Story 4 - Emails arrive in the recipient's language (Priority: P3)

A signed-in user who last chose Romanian receives application-status and account emails in Romanian.
A guest who applied while Russian was active receives their application emails in Russian, even
though they have no account.

**Why this priority**: Emails are lower frequency and need a stored per-recipient language, which
the earlier stories do not.

**Independent Test**: Switch a signed-in Talent user to Romanian, trigger a stage change on their
application, and confirm the email is Romanian; apply as a guest with Russian active, trigger a stage
change, and confirm that email is Russian.

**Acceptance Scenarios**:

1. **Given** a signed-in user switches language, **When** a notification is later sent to them,
   **Then** it uses the language they last chose, even if sent from a queue worker with no session.
2. **Given** a guest application submitted with Russian active, **When** HR moves it to a new stage,
   **Then** the guest's email is Russian.
3. **Given** no stored language for a recipient, **When** a notification is sent, **Then** it is
   English.

---

### Edge Cases

- **Mixed-language vacancy**: A description written partly in two languages is translated as a whole
  into the active language; the label still applies.
- **Technical terms**: Skill and technology names (React, Kubernetes, .NET), the brand name IT-Hunt,
  and code-like tokens are kept verbatim in both catalogue and content translations.
- **Placeholders**: A catalogue string with a placeholder (`:count vacancies`) keeps the placeholder
  intact in every language; a machine output that drops or renames one is rejected, leaving the key
  missing (and so falling back to English) rather than broken.
- **Rapid toggling**: Switching language several times quickly ends in the last chosen language with
  no mixed-language interface; in-flight content translations for an abandoned language are ignored.
- **Very long description**: A description over the configured size limit is not sent; the original
  is shown with the "Translation unavailable" note.
- **Contact details inside content**: Email addresses, phone numbers and URLs in a vacancy are
  masked before leaving the platform and restored verbatim in the translation.
- **Crawler with no cookie**: Receives the English interface and original content, with structured
  data built only from original fields.
- **Deleted vacancy**: Its cached translations disappear with it.

## Requirements *(mandatory)*

### Functional Requirements — Interface language switch

- **FR-400**: When a user changes language via the footer selector or Settings popup, all interface
  text on the current page MUST re-render in the new language without a full browser reload, and
  scroll position and unrelated UI state MUST be preserved.
- **FR-401**: In this release (P1) FR-400 MUST hold on the header, footer, Settings popup, home, job
  search, vacancy detail, and every auth page (login, register, forgot/reset password, verify email,
  confirm password).
- **FR-402**: The active language MUST continue to come from the existing session + 1-year cookie
  storage and shared `settings` prop for guests and signed-in users alike; URLs MUST NOT change with
  language.
- **FR-403**: The document language attribute MUST equal the active language on server render and
  after a live switch, and dates and numbers rendered as interface text MUST be formatted for the
  active language.
- **FR-404**: A string with no entry in the active language MUST fall back to English; a raw
  translation key, an empty label, or a placeholder token MUST NEVER be shown to a user.
- **FR-405**: Server-generated messages on in-scope pages (validation errors, flash messages, auth
  errors, pagination labels) MUST be in the active language.

### Functional Requirements — Translation catalogue

- **FR-410**: All interface strings MUST live in one catalogue per language (en, ro, ru), shared by
  server-rendered messages and React components, with English as the source language.
- **FR-411**: A developer command MUST machine-translate catalogue entries that are missing in ro or
  ru through the configured translation provider; it MUST NEVER overwrite an existing entry, so human
  corrections are permanent.
- **FR-412**: The command MUST preserve placeholders and markup tokens exactly and MUST reject any
  machine output whose placeholders differ from the English source.
- **FR-413**: Command output MUST be written to the version-controlled catalogue files so every
  machine translation is reviewable in a diff before release; the runtime MUST NOT call a provider
  for interface strings.
- **FR-414**: An automated check MUST fail when any interface string used in the code is missing from
  the ro or ru catalogue.
- **FR-415**: A glossary of never-translated terms (brand name, technology names) MUST be applied by
  the command and by content translation alike.

### Functional Requirements — Automatic content translation

- **FR-420**: When a vacancy's title or description (and a company's description, wherever a
  Talent-facing page renders it) is in a language other than the active one, Talent-facing pages
  MUST show a machine translation into the active language.
- **FR-421**: Every translated field MUST carry a visible "Automatically translated" label naming the
  source language and a per-field "Show original" / "Show translation" toggle that works without a
  reload.
- **FR-422**: Content translation MUST NEVER delay first render: cached translations are rendered
  with the page, and missing ones are fetched after first paint while the original is shown.
- **FR-423**: Translations MUST be cached per record, field and language and tied to the exact source
  text; any edit to the source MUST make the cached translation unusable, so a stale translation is
  never shown.
- **FR-424**: When the source text is already in the active language, the system MUST show it
  unlabeled and MUST remember that, so no provider call is repeated for that field and language.
- **FR-425**: When the provider is unavailable, not configured, times out, or the text exceeds the
  size limit, the page MUST still render with the original text and a short "Translation
  unavailable" note; it MUST NOT show an error page or a partial translation.
- **FR-426**: Translations MUST preserve paragraph breaks and list structure and keep glossary terms
  and skill/technology names verbatim.
- **FR-427**: HR/Employer editors MUST always show and save original text; translations MUST NEVER be
  written back to vacancy or company fields and MUST NEVER feed structured data, meta tags, search
  indexing, embeddings or Match Score.

### Functional Requirements — Privacy, limits and data lifecycle

- **FR-430**: Only employer-published public content (vacancy title/description, company
  description) and catalogue strings MAY be sent to the translation provider; Talent profiles,
  resumes, cover notes, application notes and messages MUST NEVER be sent.
- **FR-431**: Email addresses, phone numbers and URLs inside content MUST be masked before it is sent
  and restored verbatim in the stored translation.
- **FR-432**: Provider calls triggered by page views MUST be rate-limited per client and capped by a
  global daily character budget; once a limit is hit, FR-425 behaviour applies.
- **FR-433**: Cached translations MUST be deleted when their source record is permanently deleted.

### Functional Requirements — Signed-in surfaces

- **FR-440**: FR-400–405 MUST extend to Talent profile and My Applications pages.
- **FR-441**: FR-400–405 MUST extend to the dashboard, account settings pages, and every HR/Employer
  page (company, vacancy list, vacancy form, pipeline, response templates).
- **FR-442**: Values entered by users (skills, names, notes, response templates, application data)
  MUST be displayed exactly as entered, never translated.

### Functional Requirements — Notifications

- **FR-450**: When a signed-in user changes language, the choice MUST also be stored on their account
  and used as the language of every email and notification sent to them.
- **FR-451**: A guest application MUST record the language active at the time of applying, and every
  email about that application MUST use it.
- **FR-452**: A recipient with no stored language MUST receive English.

### Non-Functional Requirements

- **NFR-400 (Performance)**: Public pages remain server-rendered and held to the constitution budget
  (LCP < 2.0s, INP < 200ms, CLS < 0.1, TTFB < 500ms) in every language. Only the active language's
  catalogue is sent to the client, kept ≤ 30 KB uncompressed for P1 surfaces. Content translation
  arrives after first paint; swapping original for translated text MUST NOT shift layout beyond
  CLS < 0.1.
- **NFR-401 (Accessibility)**: WCAG 2.2 AA in all three languages — the document and any
  different-language fragment (original text shown via the toggle) carry the correct language
  attribute, the toggle is a keyboard-operable button with an accessible name and pressed state,
  and the arrival of a translation is announced politely without stealing focus.
- **NFR-402 (Privacy)**: Provider requests carry no user identifiers, cookies or IP addresses, and
  only the content allowed by FR-430 with masking per FR-431; the provider is listed as a processor
  in the privacy documentation before a real driver is enabled.
- **NFR-403 (Resilience / AI governance)**: Machine translation is an optional enhancement: no page,
  browse, search or apply flow may fail or block because of it, and machine-translated text is always
  labeled as such.

### Key Entities *(extends the 001/002 data model)*

- **ContentTranslation**: `translatable_type`, `translatable_id`, `field`, `locale`, `source_hash`,
  `source_locale`, `text` (null when the source is already in `locale`), `provider`, `created_at` —
  one cached translation per record/field/language, valid only while `source_hash` matches the
  current source text.
- **User (extended)**: `locale` (`en` | `ro` | `ru`, nullable) — the language last chosen by a
  signed-in user, used for notifications.
- **Application (extended)**: `locale` (`en` | `ro` | `ru`, nullable) — the language active when the
  application was submitted, used for guest emails.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-400**: On each P1 surface, switching between en, ro and ru updates 100% of interface strings
  without a browser reload, with scroll offset within 5px and `<html lang>` matching, in 100% of test
  runs.
- **SC-401**: The catalogue completeness check reports 0 interface strings missing from ro or ru, and
  no page in any language shows a raw key or placeholder token.
- **SC-402**: Running the machine-fill command over a catalogue with existing entries changes 0
  existing values, and 100% of newly added entries keep the exact placeholder set of their English
  source.
- **SC-403**: On a vacancy in a non-active language, the original text is visible at first paint; an
  uncached translation appears within 5s with a working provider; a repeat view renders the
  translation with the page and makes 0 provider calls.
- **SC-404**: After a vacancy's description is edited, 100% of subsequent views in another language
  show a translation of the new text, never the previous one.
- **SC-405**: With the provider disabled or failing, 100% of P1 pages render successfully with
  original content and the "Translation unavailable" note, and no server error is logged for a page
  request.
- **SC-406**: In a captured set of provider requests, 0 contain Talent data, user identifiers, email
  addresses or phone numbers; 100% of masked tokens are restored verbatim in stored translations.
- **SC-407**: axe reports zero WCAG 2.2 AA violations on every P1 surface in ro and ru, and the "Show
  original" toggle is fully operable by keyboard with its pressed state exposed.
- **SC-408**: Public P1 pages in ro and ru meet LCP < 2.0s and CLS < 0.1 on mobile Lighthouse, and the
  shared catalogue payload is ≤ 30 KB uncompressed.
- **SC-409**: On every P2 surface, switching language leaves 0 English interface strings (user-entered
  values excepted), and the vacancy editor always contains original text.
- **SC-410**: An email to a signed-in user uses their last chosen language, and an email about a guest
  application uses the language active at apply time, in 100% of test cases; recipients with none get
  English.

## Assumptions

- This feature builds on 001's stack and the header/footer settings plumbing (session + cookie,
  shared `settings` prop, `POST /settings/popup` with scroll and state preservation) unchanged.
- Supported languages stay exactly en, ro, ru, the set already accepted by the settings control;
  English remains the default and the catalogue source language.
- Laravel's built-in message groups (auth, passwords, validation, pagination) are part of the
  catalogue and machine-filled the same way as application strings.
- Search queries are not translated; semantic search behaviour is unchanged.
- Vacancy `languages`, `required_skills` and `technologies` values are data, not prose, and are shown
  as stored.
- Content translations are produced through a provider-agnostic interface; with no provider
  configured the platform behaves per FR-425 (exact provider TBD, Open Q).
- No public company page exists yet; FR-420 applies to company descriptions when one renders them.

## Open Questions

**Resolved in Clarifications (2026-11-16)**: UI strings (machine-generated catalogue, committed for
review), user content (on-demand cached machine translation with label and "Show original"),
surfaces (public P1, signed-in P2, emails P3), URLs (session/cookie only, no locale prefixes).

**Remaining — to resolve during planning (implementation-level):**

- Which provider driver ships first? (integration choice; default: an Anthropic driver behind the
  interface, with the null driver as the shipped default configuration)
- What daily character budget and per-client rate limit apply? (spec assumes 200k characters/day and
  30 uncached field translations per client per minute, both configurable)
- Should a human-reviewed flag be tracked per catalogue entry? (spec assumes review happens in the
  pull-request diff only, with no per-entry flag)
- Exact maximum description size sent for translation? (spec assumes 20,000 characters)
