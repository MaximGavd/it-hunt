# Stage 3: settle design choices, propose rules

You are stage 3. Read `hunt/redesign/design-findings.md`, `docs/design-system/design-rules.md` and
`design-rules-decisions.md`.

You may NOT edit `design-rules.md` or `design-rules-decisions.md`. They are authoritative and protected.

Write `docs/design-system/design-rules-provisional.md`: one entry per common finding, in this shape:

    ## PR-001 Short name
    - Rule: the rule, written so it can be checked
    - Source: the boards it comes from
    - Conflicts with: the existing rule it disagrees with, or "none"
    - Status: provisional

Decide ordinary visual choices yourself and log each one in `hunt/redesign/decision-log.md` with its
evidence and where the value will live (one tokens file, so changing it later is one edit): fonts
(self-host them, no third-party font requests), spacing values (Q5), glass parameters (Q4), status
colours, the motif. Fix accessibility problems with the compliant option, for example the contrast of
white text on the brand red, and say what you chose.

Precedence: the canvas governs how things look. Specs, the constitution and the code govern how things
behave. Accessibility and performance budgets are not discretionary. The explicit MUST rules in
`design-rules.md` (hover is colour only, solid brand-red main button, no native controls, symmetric
input padding) still hold: if a board breaks one, that is a canvas bug, so follow the rule and record it
in `hunt/redesign/conflicts.md`.

Queue only real blockers in `hunt/decisions.md`: an explicit conflict you cannot settle, missing access,
behaviour the boards do not define (role choice at sign-up, notification content, profile strength,
save and share, "For you" logic, AI-drafted descriptions), and anything touching data, money or privacy.

Finish with `HUNT_RESULT: GREEN`.
