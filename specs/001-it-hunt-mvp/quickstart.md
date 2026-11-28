# Quickstart: IT-Hunt MVP (local dev & verification)

## Prerequisites
- PHP 8.4 + Composer, Node 20+/24, PostgreSQL 16 with `pgvector` (prod-like) or SQLite (quick dev).
- On macOS these were installed via Homebrew: `php@8.4`, `composer`.
  Add to PATH: `export PATH="/opt/homebrew/opt/php@8.4/bin:/opt/homebrew/bin:$PATH"`.

## First-time setup
```bash
cp .env.example .env
composer install
npm install
php artisan key:generate
touch database/database.sqlite      # SQLite dev; or configure Postgres+pgvector in .env
php artisan migrate
php artisan db:seed                 # seeds demo companies, vacancies, candidates (once seeders exist)
```

## Run
```bash
composer dev     # runs php artisan serve + queue:listen + pail + vite concurrently
# App: http://127.0.0.1:8000   Vite: http://localhost:5173
```

## Verify the feature (maps to Success Criteria)
1. **Semantic search (SC-002)** — Visit `/services?q=React`; confirm "Frontend/JavaScript Engineer"
   roles appear ranked by relevance.
2. **Apply flow (SC-001)** — Open a vacancy → apply; confirm ≤5 steps and confirmation shown.
3. **HR ranking (SC-003)** — As HR, open a vacancy pipeline; filter by category "Excellent/Strong";
   confirm the list shrinks and sorts by score.
4. **One-click reject (SC-004)** — Reject an applicant; confirm single click + candidate notified.
5. **Performance (SC-005)** — Run Lighthouse (mobile) on `/jobs/{slug}`; confirm budgets met.
6. **Accessibility (SC-006)** — Run axe on public pages; confirm zero WCAG 2.2 AA violations.
7. **SEO (SC-007)** — Validate `/jobs/{slug}` JobPosting structured data in a schema validator.
8. **Fallback (SC-009)** — Disable the AI provider (config flag); confirm search/apply/post still work
   and results are labeled non-AI.

## Notes
- AI provider keys/model IDs go in `.env` (see `config/ai.php` once added). Absent keys ⇒ fallback mode.
- Queue worker must be running for embeddings/ranking/resume-parsing to complete.
