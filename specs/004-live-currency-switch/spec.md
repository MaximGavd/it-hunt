# Feature Specification: Live Currency Switch (Talent)

**Feature Branch**: `004-live-currency-switch`

**Created**: 2026-10-18

**Status**: Draft

**Input**: Conversation request to change display currency live without a full page refresh, aligned
with integer money storage and the 002 salary conversion rules.

**Relationship to 002**: This feature deepens Talent-facing salary display from
`specs/002-vacancy-page/` and the header/footer settings behaviour in
`docs/design-system/header-footer-spec.md`. Where they overlap (conversion formula, rounding,
original salary immutability), 002 remains the authority for the rules; this spec is the detailed
authority for **instant** re-display when display currency changes. It deliberately defers 002's
profile currency endpoint, salary audit API, and HR-side surfaces. Shared entities extend the 002
data model rather than duplicating it.

## Overview

**Talent** browse vacancies whose published salaries are stored as integer amounts with an ISO
currency code. They choose a display currency (MDL, EUR, USD) from the footer or Settings popup —
the same control that already updates the shared `settings` prop. **This feature** requires every
vacancy salary on the current page to re-render in the newly selected currency immediately, without
a browser reload, while preserving scroll and other UI state. Conversion uses the latest cached
exchange rates shipped with the page and the same rounding discipline as 002 (FR-114, FR-115). On
vacancy detail, converted values appear as primary text with the original published salary as
secondary information and an approximate-conversion disclaimer. **HR/Employer** surfaces and Talent
profile salary expectation fields are out of scope.

## Clarifications

### Session 2026-10-18

- Q: Which Talent-facing surfaces must re-render vacancy salaries immediately when currency changes? → A: Every Talent page that displays a vacancy salary — job search, vacancy detail, and future 002 surfaces such as wishlist cards and recommendation sections; not Talent profile salary expectation fields and not employer/HR editors.
- Q: How should live conversion happen after the currency setting is saved? → A: Client-side recomputation — pages receive authoritative original amounts + currency (+ period where applicable) and a cached exchange-rate matrix; React derives display amounts when `settings.currency` changes, without full page reload and without dropping scroll-preserving navigation options on the settings POST.
- Q: What should this spec own relative to 002 User Story 2? → A: A focused slice — live switch plus minimal server plumbing (rate cache, prop shapes, TypeScript formatter mirroring PHP); defer `PUT /profile/currency`, `GET /internal/salary/audit`, and logged-in profile currency as the primary source of truth.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Instant vacancy salary refresh (Priority: P1)

A Talent user (guest or signed in) views a page with one or more vacancy salaries — for example job
search results or a vacancy detail page. They change display currency from the footer chip or the
Settings popup Currency tab. Every visible vacancy salary on that page updates to the new currency
in the same interaction, without reloading the browser tab; scroll position and unrelated UI state
(for example an open filter panel or expanded card) remain unchanged.

**Why this priority**: Currency selection is a high-frequency control; salaries that stay in the
old currency after the footer updates feel broken and undermine trust in multi-currency display.

**Independent Test**: Seed at least two published vacancies in different currencies (for example
40,000–45,000 MDL and 2,000–3,500 EUR). Open job search, note both salary lines, switch footer
currency from EUR to USD, and confirm both lines change without navigation and without losing scroll.

**Acceptance Scenarios**:

1. **Given** a job search results page with multiple vacancies showing salaries, **When** Talent
   selects a different currency in the footer, **Then** every result card salary updates to the new
   currency without a full page reload.
2. **Given** a vacancy detail page, **When** Talent changes currency in the Settings popup, **Then**
   the primary salary line updates without a full page reload and the footer chip shows the new
   currency.
3. **Given** Talent has scrolled mid-page on search, **When** they change currency, **Then** scroll
   position is preserved within a few pixels of the prior offset.
4. **Given** a guest session, **When** currency is changed, **Then** salaries update live the same
   way as for a signed-in Talent user.

---

### User Story 2 - Rounding parity with the server formatter (Priority: P1)

Displayed salaries after a live switch use the same conversion and rounding rules as the
centralized server salary formatter defined in 002 (FR-112, FR-114, FR-115). A single shared
client module implements the 25/50 rounding rule and independent range rounding so Vitest can lock
the behaviour to the same vectors as PHPUnit.

**Why this priority**: Divergent client and server rounding would show different numbers before and
after navigation, which is worse than no live switch.

**Independent Test**: With a known MDL vacancy and a fixed rate snapshot in props, switch to EUR
and confirm the displayed bounds match the server formatter output for the same inputs.

**Acceptance Scenarios**:

1. **Given** a converted amount, **When** it is displayed after a live switch, **Then** rounding
   follows: if divisible by 25 keep it; else round to nearest 50; exact midpoints round up.
2. **Given** a salary range, **When** converted live, **Then** min and max are rounded
   independently, order is preserved (rounded min never exceeds rounded max), and identical rounded
   bounds collapse to a single displayed amount.
3. **Given** the six documented 002 rounding examples (2,320→2,300; 2,340→2,350; 2,325→2,325;
   2,350→2,350; 2,370→2,350; 2,380→2,400), **When** run through the client formatter, **Then**
   each yields the expected value.

---

### User Story 3 - Transparent vacancy detail salary (Priority: P2)

On the public vacancy detail page, Talent see the converted salary as the primary figure, the
original published amount and currency as secondary text, and a short approximate-conversion note
referencing that rates may differ from real-time market values.

**Why this priority**: Live switch must not hide that conversion is approximate or erase the
employer's published figures.

**Independent Test**: Open an MDL-range vacancy with display currency EUR; confirm primary EUR range,
secondary MDL original, and disclaimer; switch to USD and confirm all three parts update live.

**Acceptance Scenarios**:

1. **Given** a vacancy published in MDL and display currency EUR, **When** the detail page renders,
   **Then** primary salary is in EUR, secondary text shows the original MDL values, and an
   approximate-conversion disclaimer is visible.
2. **Given** the detail page is open, **When** Talent switches display currency, **Then** primary,
   secondary, and disclaimer content all update without reload.

---

### User Story 4 - Graceful handling when a rate is missing (Priority: P2)

If the rate snapshot has no fresh rate for converting a vacancy's published currency to the
selected display currency, the UI shows the original published salary only and a clear note that
conversion is unavailable — never a guessed number.

**Independent Test**: Render a page with a vacancy whose currency pair is absent from the snapshot;
select a display currency that would require that pair; confirm original-only display and note.

**Acceptance Scenarios**:

1. **Given** no usable rate for a currency pair, **When** Talent selects a display currency that
   requires that pair, **Then** the vacancy shows its original published salary and a
   conversion-unavailable indicator.
2. **Given** rate unavailable for one vacancy on a list, **When** Talent switches currency, **Then**
   other vacancies with valid rates still convert live.

---

### Edge Cases

- **Same currency as published**: When display currency equals the vacancy's published currency, show
  published amounts without conversion math; no approximate disclaimer required for that row.
- **Single-sided salary**: When only min or max is set, convert the present bound only; do not invent
  a missing bound.
- **Stale snapshot**: Rates are fixed at page load; live switch recomputes from that snapshot only —
  no silent mid-session fetch unless a future spec adds it.
- **Rapid currency toggling**: Final displayed values reflect the last selected currency; no
  interleaved partial states visible to the user.
- **Future wishlist/recommendation pages**: When those surfaces ship under 002, they MUST reuse the
  same shared salary display component and hook so live switch applies without a follow-up spec.

## Requirements *(mandatory)*

### Functional Requirements — Live display currency switch

- **FR-300**: When Talent changes display currency via the footer selector or Settings popup, every
  vacancy salary visible on the current page MUST update to the new currency without a full browser
  reload.
- **FR-301**: Live salary update MUST apply on every Talent page that displays a vacancy salary,
  including job search, vacancy detail, wishlist cards, and recommendation sections when those
  surfaces exist.
- **FR-302**: Live update MUST work for guest and authenticated Talent sessions; display currency
  MUST continue to use the shared session/cookie settings value already shared to every Inertia page
  (header-footer-spec).
- **FR-303**: Changing display currency MUST NOT reset scroll position or discard unrelated client
  UI state on the current page beyond updating salary text and related conversion notes.

### Functional Requirements — Server-provided originals and rates

- **FR-310**: For every vacancy salary rendered on an in-scope Talent page, the server MUST expose
  authoritative original integer amount(s), ISO currency code, and salary period when the vacancy
  stores one.
- **FR-311**: The server MUST expose a cached exchange-rate snapshot covering supported MDL/EUR/USD
  pairs via shared Inertia props, using the latest stored rate per pair at page render time
  (FR-112, FR-113 from 002).
- **FR-312**: The system MUST NOT persist converted salary amounts on vacancies or profiles; stored
  values remain the published originals (FR-116 from 002).
- **FR-313**: Each rate entry in the snapshot MUST include rate value, `as_of` timestamp, and source
  identifier sufficient for the approximate-conversion disclaimer on detail pages.

### Functional Requirements — Client conversion and presentation

- **FR-320**: The client MUST recompute displayed salaries when `settings.currency` changes using
  `converted = original × rate` from the page's rate snapshot (FR-112 from 002).
- **FR-321**: Client display rounding MUST follow the same 25/50 rule and range handling as the
  centralized server formatter in ONE shared TypeScript module (FR-114, FR-115 from 002).
- **FR-322**: On vacancy detail, the UI MUST show converted salary as primary text, original
  published amount and currency as secondary text, and an approximate-conversion disclaimer (minimal
  FR-111 from 002).
- **FR-323**: When no usable rate exists for a pair, the UI MUST show the original published salary
  only and MUST NOT show a converted figure; a clear conversion-unavailable note MUST appear.

### Non-Functional Requirements

- **NFR-300 (Performance)**: Live recomputation MUST complete synchronously for typical list sizes
  (≤ 50 visible vacancy salaries) without blocking interaction; currency change MUST stay within INP
  < 200ms on mid-tier mobile. Public vacancy pages remain held to LCP < 2.0s from the constitution;
  the added rate snapshot MUST be small and cache-friendly.
- **NFR-301 (Correctness)**: Client and server formatters MUST stay aligned; Vitest fixtures MUST
  cover the same rounding vectors as PHPUnit for SC-302.
- **NFR-302 (Accessibility)**: WCAG 2.2 AA — salary updates MUST be exposed to assistive technology
  (live region or updated text content), conversion-unavailable notes MUST be programmatically
  associated with the salary they describe, and currency controls remain keyboard operable.

### Key Entities *(extends the 002 data model)*

- **ExchangeRate**: `base_currency`, `quote_currency`, `rate`, `source`, `fetched_at` — latest row
  per pair at page render feeds the shared snapshot (002 sketch; owned by this spec's minimal slice).
- **Vacancy (salary props)**: Original `salary_min`, `salary_max`, `currency`, optional `period` —
  authoritative published values; never overwritten by conversion.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-300**: On job search, changing footer currency updates every visible result card salary
  without navigation or full reload in 100% of manual test runs.
- **SC-301**: On vacancy detail, changing currency updates primary salary, secondary original, and
  disclaimer without full reload in 100% of manual test runs.
- **SC-302**: The six 002 rounding examples (2,320→2,300; 2,340→2,350; 2,325→2,325; 2,350→2,350;
  2,370→2,350; 2,380→2,400) pass in Vitest for the client formatter in 100% of runs.
- **SC-303**: For any converted range in Vitest, rounded min ≤ rounded max in 100% of cases, and
  identical bounds render as a single amount.
- **SC-304**: After currency change on a scrolled search page, scroll offset differs by ≤ 5px from
  the pre-change offset in 100% of test runs.
- **SC-305**: When wishlist or recommendation surfaces display vacancy salaries, toggling currency
  updates those salaries live without reload (verified when each surface ships).
- **SC-306**: When a rate is missing for a pair, 100% of test cases show original salary only plus
  conversion-unavailable text, with zero fabricated converted amounts.

## Assumptions

- Display currency continues to use `POST /settings/popup` and the shared Inertia `settings` prop;
  syncing to `candidate_profiles.preferred_currency` remains deferred to 002.
- Exchange-rate ingestion and `config/currency.php` follow the 002 plan; this spec only requires a
  readable snapshot at render time.
- Amounts in the current schema are whole major units (consistent with existing seed data and
  `CurrencyConverter` docblock); migrating to minor units is a separate change and does not block
  this feature.
- Wishlist and recommendation UIs may not exist yet; FR-301 and SC-305 apply when those pages land,
  via the shared client salary component.

## Open Questions

**Resolved in Clarifications (2026-10-18)**: surfaces (all Talent vacancy-salary pages), mechanism
(client-side recompute), 002 scope (focused slice deferring profile PUT and audit API).

**Remaining — to resolve during planning (implementation-level):**

- Whether the rate snapshot is a full MDL/EUR/USD matrix or direct pairs only from each published
  currency (integration choice; default: direct pairs plus cross-via-EUR if needed).
- Whether Vitest duplicates PHPUnit vectors only or also runs a PHP CLI cross-check in CI
  (integration choice; default: Vitest-only with shared documented vectors).
- Exact live-region wording for screen readers on bulk list updates (UX copy choice; default: polite
  live region announcing "Salaries updated to {currency}").
