# Redesign: Company profile

**Slice**: 022-redesign-company | **Tier**: single | **Depends on**: 006, 007, 008
**Source**: board "Company profile"

## Page card

    PAGE        Company profile (resources/js/pages/employer/company.tsx, Employer/CompanyController.php)
    BOARDS      Company profile
    STATES      new company (create); existing company; pending, verified or rejected
    COMPONENTS  Input, existing SimpleSelect, Button cta
    KEEP        the create and update contract: name, description, size, website, contact email, phone; "Create company" and "Save company"; "Saved"
    ACCEPT      1 sections: Identity, Contact for candidates
                2 a verification timeline reflecting `verification_status` (pending, verified, rejected) with the verified date when present
                3 a "Public preview" card showing the company as candidates see it, updating live
                4 visual score above the threshold at 1440 px (manual until visual compare exists)
    NEEDS       the logo upload waits on a person

## Decisions made

- The timeline has three states taken from `verification_status` and `verified_at`. The board's middle
  "reviewed by an administrator" date has no stored value, so it shows no date.
- Initials stand in for the logo until uploads exist.
