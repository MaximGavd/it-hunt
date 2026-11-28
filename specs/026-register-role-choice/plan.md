# Plan: choose Candidate or Employer when creating an account

**Branch**: `026-register-role-choice` | **Spec**: [spec.md](./spec.md)

## Technical Context

Laravel on PHP 8.4, Inertia, React, PHPUnit. Existing: `Auth\RegisteredUserController`, `App\Models\User`
(roles `candidate|employer|hr|admin`, `role` already fillable), `resources/js/pages/auth/register.tsx`,
`layouts/auth/auth-split-layout.tsx`, routes `profile` and the employer `company` route, `tests/Feature/Auth`.

**Structure Decision**: validate an allow-list of two roles in the existing controller, change the redirect,
and render the board's control and second panel. No migration, no new route, no new table.

## Constitution Check

| Principle | Status |
|---|---|
| V Security and privacy | Met: allow-list of two roles; `hr` and `admin` unreachable; pinned by a test |
| Auth and permissions | Full tier: tests first, redirect and role covered |

### Source Code

```text
app/Http/Controllers/Auth/RegisteredUserController.php   # role allow-list, redirect
resources/js/pages/auth/register.tsx                     # "I am" control, form role
resources/js/layouts/auth/auth-split-layout.tsx          # second brand panel
tests/Feature/Auth/RegistrationTest.php                  # updated and extended
```
