# Phase 0 Research: IT-Hunt MVP

This document records the key decisions, their rationale, and rejected alternatives that shape the
plan. It also captures the competitor analysis that informs UX and the AI architecture proposal.

## 1. Competitor Analysis (UX / friction)

Analysis of Rabota.md, LinkedIn Jobs, and hh.ru from candidate, employer, and HR perspectives. The
goal is to understand *why* users struggle and design a better experience — not to copy.

| Area | Rabota.md | LinkedIn Jobs | hh.ru | IT-Hunt improvement |
|------|-----------|---------------|-------|---------------------|
| IT focus | General jobs; IT diluted | Global, noisy for local IT | General; strong but broad | IT-only, Moldova-focused taxonomy of roles/skills |
| Search quality | Keyword-only, weak ranking | Keyword + opaque relevance | Keyword + many filters | Semantic search; related roles match without exact words |
| Filtering | Limited, coarse | Decent but cluttered | Powerful but overwhelming | Curated IT filters (stack, seniority, work type) — fewer, sharper |
| Mobile UX | Dated, slow | Heavy app-first | Functional, dense | Mobile-first, fast, minimal JS |
| Apply flow | Multi-step, account-gated | "Easy Apply" but noisy | Multi-step | ≤5-step apply, minimal account, free |
| HR screening | Manual list review | Manual + paid tools | Manual + filters | AI Match Score + category filter; one-click actions |
| Rejection UX | Often silence/ghosting | Silence | Templates, manual | One-click respectful rejection, customizable |
| Performance | Slow pages | Heavy | Dense, medium | Core Web Vitals budgets as release gates |
| SEO | Basic | Walled garden | Good | JobPosting structured data + sitemap on every job |

**Key friction points to eliminate**: keyword-only search, account walls before browsing, cluttered
filters, ghosting candidates, slow mobile pages, and HR drowning in unranked applicants.

## 2. AI Architecture Proposal

**Decision**: Two-layer AI — (a) **embeddings** for semantic retrieval, (b) an **LLM** for scoring,
explanation, extraction, and vacancy assistance — behind a provider-agnostic `AiMatchingService`
interface with a deterministic fallback.

- **Embeddings + retrieval**: Generate embeddings for vacancy text and candidate profiles/resumes.
  Store in Postgres via `pgvector`; retrieve with cosine similarity + metadata filters (stack,
  seniority, location). This powers semantic search and the personalized feed.
- **Ranking/scoring (RAG)**: For a given vacancy, retrieve top-K candidate applications by vector
  similarity, then have the LLM produce an explainable Match Score (0–100), a category, and
  contributing factors (skills, experience, seniority, stack, language). Persist the result so HR
  reads it instantly; recompute on relevant changes.
- **Resume parsing / skill extraction**: LLM extracts skills, technologies, seniority, years of
  experience, and previous companies from uploaded resumes; results are candidate-confirmed.
- **Vacancy assistance**: LLM suggests skills, salary ranges, wording/inclusiveness improvements, and
  detects likely duplicates via embedding similarity to existing vacancies.
- **Fallback (Principle I)**: If the AI provider is unavailable, `FallbackMatcher` uses deterministic
  keyword + filter matching and a heuristic score; results are labeled non-AI. Browse/apply/post
  never depend on AI availability.
- **Provider choice**: Abstracted. Default to a hosted embeddings + LLM provider; the interface allows
  swapping providers or self-hosting later. Model IDs and keys are configuration, not code.
- **Privacy (Principle V)**: PII (names, emails, phone) is stripped/minimized before content is sent
  to any third-party model; only role-relevant text is embedded/scored.

**Rejected alternatives**:
- *Pure keyword search* — fails the AI-first mandate and the "React → Frontend Engineer" requirement.
- *Dedicated vector DB (Pinecone/Weaviate) for MVP* — added ops burden; `pgvector` is sufficient at
  MVP scale (Principle VI). Deferred until scale demands it.
- *Synchronous AI on request path* — would breach TTFB/INP budgets; AI runs in queued jobs.

## 3. Rendering & Performance

**Decision**: Server-side render public pages (home/feed, search, vacancy, company) via Inertia SSR;
authenticated dashboards may be client-rendered. Use pagination/virtualization for all long lists.

- **Rationale**: Principle II budgets and Principle VII SEO both require fast, crawlable HTML.
- **Rejected**: Full SPA client rendering — hurts LCP/TTFB and SEO for the most valuable pages.

## 4. Data Store

**Decision**: PostgreSQL 16 + `pgvector` in production; keep SQLite for local dev/tests.

- **Rationale**: Vector similarity search is required; Postgres provides it without a second datastore.
- **Rejected**: SQLite in prod (no vector search); separate vector DB (premature at MVP scale).

## 5. Authentication & Roles

**Decision**: Laravel Fortify/Sanctum for auth, email verification, and social login; four roles
(Candidate, Employer, HR, Admin) enforced via policies/middleware. Company verification is an
admin-assisted workflow in MVP.

- **Rationale**: Principle V (secure auth, verification) and FR-041 role boundaries.

## 6. Open Questions (to resolve during clarify/implementation)

- Launch UI languages (English-first with i18n vs. Romanian/Russian at launch)?
- Specific embeddings + LLM provider and model IDs, and hosting (hosted vs. self-hosted)?
- Employer monetization model (out of MVP scope, but affects vacancy limits/verification)?
- Depth of interview scheduling in MVP (status-only vs. calendar integration)?
- Company verification criteria and evidence required?
