# Redesign: Create account

**Slice**: 014-redesign-register | **Tier**: single | **Depends on**: 006, 007, 013
**Source**: board "Create account" (candidate and employer variants)

## Page card

    PAGE        Create account (resources/js/pages/auth/register.tsx, layouts/auth/auth-split-layout.tsx, Auth/RegisteredUserController.php)
    BOARDS      Create account (both variants)
    STATES      empty; field errors; processing
    COMPONENTS  split layout from slice 013, Input, Button cta
    KEEP        the existing fields (name, email, password, confirmation) and validation; log in link; today every new account is a candidate
    ACCEPT      1 same split layout as Log in; fields with labels
                2 password and confirmation sit side by side on wide screens
                3 the brand panel shows the candidate or the employer illustration
                4 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       the "I am" role choice waits on a person

## Decisions made

- The role choice is not built. `RegisteredUserController` creates candidates only, and how an employer
  account gets its company, verification and role is product behaviour the board does not define (T003).
- Until then the page ships with the candidate variant of the brand panel only.
