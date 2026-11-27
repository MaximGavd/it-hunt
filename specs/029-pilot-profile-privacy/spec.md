# Pilot: candidate profile visibility and preferences

**Tier**: full | **Source**: IT-Hunt Redesign, Pilot board C1.

## Scope and decisions

Candidates control whether employers can discover them. The user confirmed on 2026-11-27 that
“Open to offers” is off by default for both new and existing candidates. Excluding paid sourcing
does not exclude a free, consent-based employer search. Do not implement payments or billing.

## Acceptance

- AC-1: Discovery is opt-in, off for existing and new profiles, and never changes the candidate's
  ability to browse and apply. Pausing stops new invitations and hides the profile from search.
- AC-2: Candidates can exclude companies without notifying them; excluded companies cannot see the
  candidate in discovery or initiate a new invitation. Server-side authorization enforces this.
- AC-3: Candidate salary has an explicit currency, pay period and gross/net basis, and relevant
  conditions can be marked required. Unknown values remain unknown.
- AC-4: A preview accurately shows the anonymous discovery profile and the identifying fields hidden
  until the candidate agrees. Name, photo, email, phone, CV and identifying links are never sent in
  the discovery response.
- AC-5: Privacy defaults, authorization, races, deletion and existing applications are covered by
  tests. Do not infer that a company may view the candidate's pre-existing applications via discovery.

## Page card

PAGE: candidate profile and privacy preview.
BOARDS: Pilot C1 profile and job preferences.
STATES: opted out, open, paused, excluded companies, empty preferences, validation errors.
COMPONENTS: existing profile form and accessible switch components.
KEEP: existing applications, candidate profile data and multi-work-type preference.
ACCEPT: AC-1–AC-5 and visual score above the repository threshold at 1440 px.
NEEDS: review of personal-data handling and company exclusion policy before implementation.
