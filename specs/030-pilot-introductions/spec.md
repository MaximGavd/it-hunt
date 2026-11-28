# Pilot: free candidate discovery and introductions

**Tier**: full | **Source**: IT-Hunt Redesign, Pilot boards C3, HR2 and HR3.
**Depends on**: 029 privacy controls and an approved personal-data contract.

## Scope

An employer searches from a specific vacancy, sees eligible anonymous profiles, and sends an
invitation. The candidate can ask about a condition, decline, or accept and choose the details to
share. This is free functionality: no paid sourcing, billing, fees, limits, invoices or charges.

## Acceptance

- AC-1: Search excludes opted-out or paused profiles, excluded companies and candidates who fail
  essential conditions; unknown information is labelled rather than invented. Anonymous data uses a
  server-enforced allowlist, never names, contact details or identifying links before consent.
- AC-2: An invitation shows company, role, terms and reason. A candidate can ask a question without
  revealing contact details, decline in one action with an optional reason, or accept after choosing
  exactly which available personal details the company receives.
- AC-3: HR sees sent, question received, accepted, declined and closed states and may answer or close.
  Changed essential terms require candidate reconfirmation.
- AC-4: There is at most one active invitation for a candidate and vacancy. Concurrent or repeated
  requests cannot create duplicate introductions, application records or messages.
- AC-5: Role/company ownership, consent, exclusions, revocation, audit and deletion are enforced
  server-side and tested, including direct URLs and race conditions.

## Page card

PAGE: employer candidate search and outgoing invitations; candidate incoming invitations.
BOARDS: Pilot HR2, HR3 and C3.
STATES: no eligible candidates, anonymous search, invited, question, accepted, declined, closed.
COMPONENTS: existing employer and candidate navigation and pipeline components.
KEEP: existing candidate-initiated applications and their authorization.
ACCEPT: AC-1–AC-5 and visual score above the repository threshold at 1440 px.
NEEDS: 029 is complete; privacy contract and candidate consent are verified before any launch.
