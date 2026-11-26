# Redesign: Home

**Slice**: 010-redesign-home | **Tier**: single | **Depends on**: 006, 007, 008, 009
**Source**: board "Home" (`docs/design-reference/Home.png` once exported)

## Page card

    PAGE        Home (resources/js/pages/home.tsx, layouts/app/app-home-content.tsx, app/Http/Controllers/HomePageController.php)
    BOARDS      Home
    STATES      guest; signed-in candidate with a profile; signed-in without a profile
    COMPONENTS  ScopeBackdrop, BracketFrame, MatchRing, MatchBadge, Button cta, header, footer
    KEEP        search form submits `q` to /jobs; all copy through t(); the "Support us / Become a sponsor" block; header and footer from slice 008
    ACCEPT      1 hero: scope rings and dot grid behind the headline, one serif italic accent, glass search bar framed by red corner brackets
                2 "Try" chips link to /jobs?q=React, DevOps, QA, Data, Mobile
                3 "Every vacancy, ranked for you": three cards; a candidate with a profile sees MatchRing and a reason line, a guest sees the newest published vacancies without a ring
                4 three-step "how matching works" and the employer section with a clearly labelled sample pipeline
                5 "Browse by role" chips link to /jobs?q=
                6 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       nothing; the ranked cards need slice 009, which is earlier in the queue

## Decisions made

- Guests see the three newest published vacancies with no ring and a "sign up to see your match" hint. The board shows rings; for a guest there is no profile to score.
- The sample pipeline in the employer section is static sample data, labelled as a preview.
- Role chips are a fixed list: Frontend, Backend, Full-stack, DevOps, QA, Data & ML, Mobile, UI/UX Design, Product & PM, Security.
