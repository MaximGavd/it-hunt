# Redesign: My applications

**Slice**: 017-redesign-applications | **Tier**: single | **Depends on**: 006, 007, 008
**Source**: board "My applications"

## Page card

    PAGE        My applications (resources/js/pages/candidate/applications.tsx, Candidate/MyApplicationsController.php)
    BOARDS      My applications
    STATES      with applications; none yet ("No applications yet."); with and without employer messages
    COMPONENTS  StepTrack, MatchBadge, Badge
    KEEP        the rows the controller returns (stage, applied date, vacancy, company); the notifications list "Messages from employers"; "Browse jobs" link in the empty state
    ACCEPT      1 each application is a card with logo initials, title, company, applied date, a stage chip and a StepTrack
                2 a rejected application shows the rejected variant, not a full track
                3 the Active and Closed filter is a segmented control that filters client-side
                4 the messages column lists employer messages with company, relative time and type chip
                5 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       nothing

## Decisions made

- The match percentage on a card shows only when the application has a stored `ai_match_score`. It is
  the candidate's own score for their own application.
- The board's "Reply by email" button is not built: the notification data carries no reply address.
- Closed means rejected, hired, or an application to a closed vacancy.
