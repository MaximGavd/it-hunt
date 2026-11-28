# Pilot: applications and interviews

**Tier**: full | **Source**: IT-Hunt Redesign, Pilot boards C4 and HR4.
**Depends on**: 030 for invited applications; existing applications must continue to work alone.

## Acceptance

- AC-1: Applications show whether the candidate applied or was invited, the next step, responsible
  party and response date when known. Closed and declined invitations are not presented as active.
- AC-2: After an introduction is accepted, the current interview time can be shown and a candidate
  can request rescheduling; an older time is not shown as current.
- AC-3: HR can track an interview outcome and next step using existing pipeline actions. Repeated
  rejection or scheduling actions do not duplicate messages, events or applications.
- AC-4: No interview fee, charge, invoice, price, payment status or paid sourcing is created or shown.
- AC-5: Company and candidate authorization, time zones, concurrent changes, notifications and
  failure states are tested; unknown dates or responsibilities are never invented.

## Page card

PAGE: candidate applications and HR pipeline.
BOARDS: Pilot C4 applications and interviews and HR4 pipeline and decisions.
STATES: applied, invited, waiting, scheduled, reschedule requested, closed and missing information.
COMPONENTS: existing application history and HR pipeline.
KEEP: existing application and rejection flows, notifications and user privacy.
ACCEPT: AC-1–AC-5 and visual score above the repository threshold at 1440 px.
NEEDS: 030 for invitation-specific states; interview scheduling behavior requires human confirmation.
