# Redesign: My profile

**Slice**: 016-redesign-profile | **Tier**: single | **Depends on**: 006, 007, 008
**Source**: board "My profile"

## Page card

    PAGE        My profile (resources/js/pages/candidate/profile.tsx, Candidate/ProfileController.php)
    BOARDS      My profile
    STATES      filled; empty; saving; saved; validation errors
    COMPONENTS  ChipInput, SegmentedControl, NumberInput, Input, Button cta
    KEEP        the fields and the `PUT /profile` contract: headline, bio, seniority, years of experience, skills, technologies, languages, salary range, work type, portfolio and social URLs, resume; "Saved" confirmation; "Your skills and preferences power job matching"
    ACCEPT      1 sections: About you, Experience and preferences, Skills stack and languages, Portfolio and resume
                2 skills, technologies and languages use ChipInput (add, remove, keyboard)
                3 work type uses the segmented control; years uses the two-arrow number input
                4 salary from and to show the display currency prefix and "/ month"
                5 the right column explains how the match is scored (skills, stack, languages, seniority)
                6 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       profile strength and skill suggestions wait on a person

## Decisions made

- The board's work type is a multi-select; the schema stores one value. The page keeps one value and the
  difference is recorded in `hunt/redesign/conflicts.md`.
- Chip values are submitted as the same arrays the form sends today.
