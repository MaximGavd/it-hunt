# Quickstart: choose Candidate or Employer when creating an account

## Run

```bash
php artisan test --filter=Registration
composer test
```

## Verify (maps to Success Criteria)

1. `RegistrationTest` posts `role=employer`, asserts the stored role, the signed-in user and the redirect to the company page (SC-1001).
2. The same test posts `candidate` and no role, asserts `candidate` and the redirect to the profile page (SC-1001).
3. The same test posts `admin`, `hr` and `moon`, asserts an error on `role` and no user row (SC-1002).
4. A feature test signs in as a new employer, creates a company, and asserts a second employer cannot read it (SC-1003).
5. Browser (tester, `playwright-cli -s=spec-tester`): open `/register`, assert "I am" with two buttons, press "Hiring", assert the right panel shows "Applicants · sorted by match" and "The best fit, on top.", submit a new account and assert it lands on the company page; compare with `docs/design-reference/boards/Register.dc.html` (SC-1004).
