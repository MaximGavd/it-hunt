# Redesign: Response templates

**Slice**: 023-redesign-templates | **Tier**: single | **Depends on**: 006, 007, 008
**Source**: board "Response templates"

## Page card

    PAGE        Response templates (resources/js/pages/employer/templates.tsx, Employer/TemplateController.php)
    BOARDS      Response templates
    STATES      four templates; editing one; saved; no company yet ("Create your company first.")
    COMPONENTS  Input, Button cta, Badge
    KEEP        the four templates (Invite to interview, Move to next stage, Request additional information, Decline candidate), their subject and message fields and `PUT /employer/templates`; "Save templates"; "Saved"
    ACCEPT      1 left list of the four templates with an icon and the selected one marked
                2 right editor: subject and message for the selected template
                3 a "How the candidate sees it" preview that updates as you type
                4 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       nothing

## Decisions made

- The board's "Used N times" line has no data behind it and is not built.
- Selection is client state; one save sends all four templates, as today.
