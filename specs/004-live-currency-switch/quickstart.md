# Quickstart: Live Currency Switch (local dev & verification)

## Prerequisites

Same as 002 (PHP 8.4, Composer, Node, Postgres+pgvector or SQLite). Additionally:

- Exchange-rate provider config in `config/currency.php` (+ API key if the chosen provider needs one).
- Queue worker AND scheduler running (rate refresh into `exchange_rates`).

## Setup (on top of 002 setup)

```bash
php artisan migrate                 # + exchange_rates table
php artisan db:seed                 # demo: multi-currency vacancies (MDL/EUR) with salary ranges
php artisan schedule:work &         # refresh exchange rates on cadence from config/currency.php
```

## Run

```bash
composer dev                        # serve + queue:listen + pail + vite
```

## Verify (maps to Success Criteria)

1. **Search live switch (SC-300)** — Open `/jobs` with at least two vacancies in different published
   currencies; note salary lines; change footer currency to USD; confirm every card salary updates
   without navigation or full reload.
2. **Detail live switch (SC-301)** — Open a vacancy with an MDL range; set display EUR; confirm
   primary EUR range, secondary MDL original, and disclaimer; switch to USD and confirm all three
   update without reload.
3. **Rounding vectors (SC-302)** — Run Vitest suite for `salary-format.ts`; confirm six 002 examples
   pass.
4. **Range order (SC-303)** — Run Vitest range cases; confirm rounded min ≤ max and collapsed singles.
5. **Scroll preserved (SC-304)** — Scroll mid-page on search, change currency, confirm scroll offset
   within 5px.
6. **Future surfaces (SC-305)** — When wishlist or recommendation pages show vacancy salaries, toggle
   currency and confirm live update (skip until those pages exist).
7. **Missing rate (SC-306)** — With a vacancy currency pair absent from `exchangeRates`, select a
   display currency requiring that pair; confirm original salary only and conversion-unavailable text,
   no fabricated converted amount.
