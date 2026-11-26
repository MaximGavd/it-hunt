# Redesign: Post a vacancy

**Slice**: 020-redesign-vacancy-editor | **Tier**: single | **Depends on**: 006, 007, 008
**Source**: board "Post a vacancy"

## Page card

    PAGE        Post a vacancy (resources/js/pages/employer/vacancies/form.tsx, Employer/VacancyController.php)
    BOARDS      Post a vacancy
    STATES      new; editing a draft; editing a published vacancy; validation errors; no company yet
    COMPONENTS  ChipInput, SegmentedControl, NumberInput, existing SimpleSelect
    KEEP        the create and update contract; the editor shows the original text, not the translation (EmployerEditorOriginalTest); the salary stays in its original currency; "Created as a draft, publish from the vacancies list"
    ACCEPT      1 sections: The role, Salary, What you need, Description
                2 work type and employment use segmented controls
                3 required skills, technologies and languages use ChipInput
                4 a live preview card shows the vacancy as candidates see it
                5 a "Matching check" lists three deterministic checks: salary range set, languages listed, a skill present in both skills and stack
                6 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       the description toolbar and the AI draft button wait on a person

## Decisions made

- The three matching checks are computed in the browser from the form values. They are advice only and
  never block saving.
- The description stays a plain textarea until its storage format is decided (T006).
