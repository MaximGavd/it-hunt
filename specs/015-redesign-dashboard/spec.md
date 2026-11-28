# Redesign: Dashboard

**Slice**: 015-redesign-dashboard | **Tier**: single | **Depends on**: 006, 007, 008, 009
**Source**: board "Candidate dashboard"

## Page card

    PAGE        Dashboard (resources/js/pages/dashboard.tsx, a new DashboardController replacing the closure in routes/web.php)
    BOARDS      Candidate dashboard
    STATES      candidate with a profile; candidate without a profile; employer or HR (hub links); no applications yet
    COMPONENTS  MatchRing, StatTile, shell sidebar, Button cta
    KEEP        the role-aware hub for employers and HR (links to vacancies, company, templates), restyled; verified middleware on the route
    ACCEPT      1 greeting with the first name and a one-line summary
                2 "Top matches today": up to three vacancies with ring, salary and reason
                3 "My applications": active count, a stacked stage bar, counts per stage
                4 "Updates": the latest two employer messages with a type chip and relative time
                5 "Where do you want to go?": three cards (Browse jobs, My applications, My profile)
                6 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       the notifications bell waits on a person

## Decisions made

- Employers and HR keep the hub of links; only candidates get the new dashboard view.
- "Updates" reads the `notifications` rows the applications page already reads.
- A candidate without a profile sees a "complete your profile" card in place of top matches.
