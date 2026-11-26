# Redesign: choose Candidate or Employer when creating an account

**Slice**: 026-register-role-choice | **Tier**: full | **Depends on**: 014, 024
**Board**: `docs/design-reference/boards/Register.dc.html` ("I am" choice, two brand panels, per-role next step)
**Date**: 2026-11-27

## Goal

The Register board opens with an "I am" choice: "Looking for a job" or "Hiring". The code has no choice,
every account is a candidate. The owner reported the page as not like the design. An earlier decision
dropped the choice; the owner has overruled it. This slice restores it, on the existing roles.

## Requirements

- **FR-1001** `POST /register` accepts `role`: `candidate` or `employer`. Missing means `candidate`.
  Any other value, including `hr` and `admin`, fails validation on `role`. The role is stored on the new user.
- **FR-1002** After registering, a candidate goes to the profile page and an employer goes to the company
  page (the board's per-role destination). Both are signed in. Email verification behaves as today.
- **FR-1003** An employer account has no company until it creates one on the company page; nothing about
  company verification, vacancy publishing or admin approval changes. The employer sees the existing
  "create your company profile first" paths.
- **FR-1004** The page has the board's "I am" control: two buttons in a two-column grid with 10 px gap,
  16 px padding, 12 px radius; selected: red 8% fill and red 1 px border with a red icon; unselected:
  `#131319` fill, `#262630` border, grey icon. Candidate is selected first. Titles "Looking for a job"
  and "Hiring"; helper lines "Free, always" and "Post and manage vacancies".
- **FR-1005** The right panel follows the choice, as on the board: candidate shows the three steps and
  "Stop scrolling. Start matching."; employer shows the "Applicants · sorted by match" sample card
  (clearly sample content, aria-hidden) and "The best fit, on top.".
- **FR-1006** The submitted form carries the chosen `role`; the two password fields stay side by side.
- **FR-1007** Social sign-in (if present) and the login flow are unchanged. Existing users keep their roles.

## Non-functional

- **NFR-1001** No user can become `hr` or `admin` through any public route. A test pins this.

## Success criteria

- **SC-1001** Registering with `role=employer` stores `employer`, signs in, and redirects to the company page; with `candidate` or no role, stores `candidate` and redirects to the profile page (FR-1001, FR-1002).
- **SC-1002** `role=admin`, `role=hr` and `role=moon` are rejected with an error on `role` and create no user (FR-1001, NFR-1001).
- **SC-1003** A freshly registered employer can open the company page and create a company, and cannot see another company's data (FR-1003).
- **SC-1004** In the browser the control toggles, the panel switches, and the submitted role matches the selection (FR-1004 to FR-1006).
- **SC-1005** The existing registration tests still pass, with the new redirect updated deliberately (FR-1007).
