# Pilot: job search and vacancy terms

**Tier**: full | **Source**: IT-Hunt Redesign, Pilot boards C1 and C2, reviewed 2026-11-27.

## Scope

Improve public vacancy search and the candidate's view of vacancy terms. Preserve public browsing,
existing application flows, and the existing currency conversion service. This slice adds no paid
sourcing, billing, pricing, spending limits, or payment-related interface.

## Acceptance

- AC-1: With identical filters, `frontend`, `front-end`, and `front end` return the same vacancies
  in the same order. Exact matches rank above related ones, and Java never aliases JavaScript.
- AC-2: Salary currency, period and gross/net basis are explicit when supplied. Comparison uses the
  existing exchange-rate source, preserves the original range, labels approximate conversion, and
  never guesses a missing rate, period or tax basis.
- AC-3: The vacancy editor can record office days, whether work from Moldova is permitted, team and
  interview languages and hiring stages; vacancy details show known values and label unknowns.
- AC-4: Job details separate known matched conditions from information needing clarification,
  grounded in saved candidate and vacancy data, without revealing private candidate data publicly.
- AC-5: Existing filters, guest search and applications continue to work, with accessible,
  responsive loading, empty and error states.
- AC-6: Preserve guarded partial-word search, including `develop` → `developer`, `front` →
  `frontend`, and `type` → `typescript`, while keeping Java and JavaScript distinct in both
  directions. Rank exact matches above partial matches and preserve equivalent frontend spellings.
  The user approved this on 2026-11-27. Do not expand other synonyms without a product decision.

## Page card

PAGE: jobs and vacancy details; employer vacancy editor.
BOARDS: Pilot C2 Job search and vacancy details; HR1 vacancy terms, excluding paid sourcing.
STATES: guest, signed-in, filtered, no results, missing terms, unavailable exchange rate.
COMPONENTS: existing search, salary and vacancy editor components.
KEEP: existing ranking fallback, original salary values, published vacancy and application rules.
ACCEPT: AC-1–AC-5, and visual score above the repository threshold at 1440 px.
NEEDS: no dependency on candidate discovery or invitations.
