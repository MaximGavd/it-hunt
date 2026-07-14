# Quickstart: Vacancy Page (local dev & verification)

## Prerequisites
Same as 001 (PHP 8.4, Composer, Node, Postgres+pgvector or SQLite). Additionally:
- OAuth credentials for Google + LinkedIn in `.env` (`services.php`).
- Exchange-rate provider config in `config/currency.php` (+ API key if the chosen provider needs one).
- Queue worker AND scheduler running (delayed decline notifications, rate refresh).

## Setup (on top of 001 setup)
```bash
php artisan migrate            # adds exchange_rates, vacancy_filters, wishlist_items,
                               # salary_proposals, decline_notifications, social_accounts,
                               # cv_access_logs + vacancy/application/profile columns
php artisan db:seed            # demo: multi-currency vacancies, filters, applicants, saved items
```

## Run
```bash
composer dev                   # serve + queue:listen + pail + vite
php artisan schedule:work &    # scheduler for delayed notifications + rate refresh (dev)
```

## Verify (maps to Success Criteria)
1. **For You (SC-100/101)** — As a logged-in Talent matching a vacancy, confirm the badge shows only
   above threshold and the explanation lists only real profile/vacancy facts.
2. **Salary rounding (SC-102/103)** — View a MDL vacancy as EUR; confirm converted+rounded values match
   the rounding table; ranges keep order; run the `SalaryFormatter` unit suite.
3. **Salary audit (SC-104)** — Confirm original amount/currency/period + rate/timestamp are retrievable.
4. **Wishlist (SC-105/106)** — Save/remove a vacancy (idempotent); HR sees "Saved by N" with no identities.
5. **Filters (SC-107)** — Suggest AI filters; try to publish with an unapproved AI filter → blocked.
6. **Eligibility (SC-108)** — A candidate failing a mandatory filter lands in "Does Not Meet Mandatory",
   still reviewable, not auto-rejected (unless `auto_reject_enabled`).
7. **Match bands (SC-109)** — Verify boundary scores (39/40, 54/55, 69/70, 79/80, 89/90) map to bands.
8. **Decline (SC-110)** — Decline an applicant; confirm notification queued for next-day 10:00 Talent-local
   with approved wording.
9. **Auth (SC-111)** — Sign in via Google/LinkedIn/email; pick role; no social password stored; no
   LinkedIn data imported.
10. **Performance (SC-112)** — Lighthouse the public vacancy page (mobile); AI explanation loads async,
    not blocking initial render; public page meets LCP < 2.0s.
