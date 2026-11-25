<!--
Sync Impact Report
==================
Version change: (template) → 1.0.0
Ratification: initial adoption
Modified principles: n/a (initial creation)
Added sections:
  - Core Principles (7): AI-First, Performance as a Feature, Candidate-First & Free,
    Accessibility & Inclusivity, Security/Privacy/Trust, Radical Simplicity, SEO & Discoverability
  - Technology & Architecture Constraints
  - Quality Gates & Development Workflow
  - Governance
Removed sections: none
Templates requiring updates:
  ✅ .specify/templates/plan-template.md (Constitution Check references generic gates — compatible)
  ✅ .specify/templates/spec-template.md (compatible; NFR sections align with principles)
  ✅ .specify/templates/tasks-template.md (compatible; add a11y/perf/security task categories at plan time)
Follow-up TODOs: none
-->

# IT-Hunt Constitution

IT-Hunt is an AI-first IT recruitment platform for Moldova. Its mission is to be the
first platform both companies and developers think of when hiring or looking for IT jobs —
faster, simpler, more accurate, and more trustworthy than Rabota.md, LinkedIn Jobs, and hh.ru.
This constitution defines the non-negotiable principles every feature, design, and technical
decision MUST satisfy.

## Core Principles

### I. AI-First Matching (NON-NEGOTIABLE)
AI is a core capability, not an optional add-on. Every major workflow — candidate search,
job feed, resume analysis, HR ranking — MUST use semantic understanding rather than keyword
matching alone.

- Search and matching MUST understand meaning: a candidate with React/Next.js/TypeScript MUST
  surface for "Frontend Engineer", "JavaScript Engineer", and "React Developer" without exact
  wording.
- Every applicant shown to HR MUST carry an explainable AI Match Score and category
  (Excellent / Strong / Good / Potential / Weak / Not Suitable).
- AI outputs MUST be explainable (why this match/score) and MUST degrade gracefully: if an AI
  service is unavailable, the platform falls back to deterministic search and clearly labels
  results as non-AI. AI failures MUST NOT break core browsing or applying.

Rationale: The single differentiator over incumbents is match accuracy with minimal user effort.

### II. Performance as a Feature (NON-NEGOTIABLE)
Speed is a product feature with hard budgets, not a nice-to-have. These targets are release gates:

- Lighthouse Performance ≥ 95 (mobile), LCP < 2.0s, INP < 200ms, CLS < 0.1, TTFB < 500ms.
- List/search pages MUST use pagination or virtualization; no unbounded client rendering.
- Ship minimal JavaScript: code-split, tree-shake, lazy-load below-the-fold, and prefer
  server-rendered HTML for first paint on public pages.
- A change that regresses a Core Web Vitals budget MUST NOT be merged until the regression is
  resolved or explicitly waived by governance.

Rationale: Users abandon slow recruitment sites; measurable speed is the promise to beat LinkedIn Jobs.

### III. Candidate-First & Free
The platform is completely free for candidates, and the candidate experience is the primary
design driver.

- No feature MAY place a paywall, mandatory account, or dark pattern between a candidate and
  browsing/searching/applying for public jobs.
- Every candidate-facing flow (search → job → apply) MUST be usable end-to-end on a phone.
- Rejections and status changes MUST be communicated respectfully and promptly.

Rationale: Candidate supply and trust are the network-effect engine; friction here loses the market.

### IV. Accessibility & Inclusivity
The platform MUST conform to WCAG 2.2 AA. This is a gate, not a backlog item.

- Full keyboard operability, visible focus states, correct semantic HTML/ARIA, screen-reader
  support, `prefers-reduced-motion` respect, and sufficient contrast are required on every screen.
- Forms MUST have programmatic labels, error association, and non-color-only status signals.
- Automated a11y checks (axe or equivalent) MUST pass in CI; new violations block merge.

Rationale: Accessibility widens reach and is a legal and ethical baseline in the EU-aligned market.

### V. Security, Privacy & Trust (NON-NEGOTIABLE)
User data — resumes, contact details, application history — is sensitive by default.

- GDPR compliance is mandatory: lawful basis, consent where required, data export, and deletion
  ("right to be forgotten") MUST be supported.
- Authentication MUST be secure (hashed credentials, email verification, session/token hygiene).
  Employers/companies MUST be verifiable to prevent fraud.
- Rate limiting, spam/fraud protection, and audit logging of sensitive actions are required.
- Personal data MUST NOT be sent to third-party AI services without a documented processing
  basis and PII minimization.

Rationale: A recruitment platform lives or dies on trust; one breach or scam undermines the brand.

### VI. Radical Simplicity
IT-Hunt exists to remove the complexity users hate in existing platforms. Simplicity is a
principle, not an aesthetic.

- Every added field, filter, step, or screen MUST justify its existence against the user journey;
  when in doubt, cut it.
- Core actions (find a job, apply, post a vacancy, reject a candidate) MUST be reachable in the
  fewest possible steps — high-value actions like rejection are one click.
- New complexity MUST be justified in the plan's Complexity Tracking section or rejected.

Rationale: The competitive gap is UX; feature bloat recreates the very problems we are solving.

### VII. SEO & Discoverability
Public content (jobs, companies) MUST be built to be found and shared.

- Job and company pages MUST emit valid structured data (JobPosting, Organization schema),
  Open Graph, and Twitter Card metadata, with canonical URLs and human-friendly slugs.
- An up-to-date XML sitemap and correct metadata MUST be maintained for all public pages.

Rationale: Organic discovery through search engines is the lowest-cost acquisition channel.

## Technology & Architecture Constraints

- The current codebase is Laravel 12 (PHP 8.4) + Inertia + React 19 + TypeScript + Tailwind v4
  + Vite. New work MUST fit this stack unless a plan explicitly justifies deviation.
- Public, SEO-critical pages MUST be server-rendered (Inertia SSR or equivalent). AI/vector
  workloads MAY run as separate services but MUST expose clear, versioned APIs.
- The AI architecture (RAG, embeddings, vector DB, ranking) is proposed and justified per feature
  in `plan.md`; no AI dependency may become a single point of failure for core browsing.
- Data model changes go through migrations; migrations MUST be correct and reversible.

## Quality Gates & Development Workflow

Every feature MUST pass these gates before it is considered done:

1. **Spec traceability** — implemented behavior maps to requirements and acceptance criteria.
2. **Performance** — Core Web Vitals budgets (Principle II) verified on affected pages.
3. **Accessibility** — automated a11y checks pass; keyboard + screen-reader path verified.
4. **Security & privacy** — authz/authn, rate limits, and PII handling reviewed (Principle V).
5. **AI quality** — where AI is used, matching/ranking is evaluated for relevance and explainability.
6. **Tests** — critical flows covered; changes verified by exercising the real app, not only unit tests.

Reviews MUST verify compliance with these principles. Unjustified complexity is grounds to reject.

## Governance

This constitution supersedes other practices where they conflict. Amendments MUST be documented
in this file with a Sync Impact Report, versioned per semantic versioning, and propagated to
dependent templates (`plan-template.md`, `spec-template.md`, `tasks-template.md`).

- **MAJOR**: Backward-incompatible removal or redefinition of a principle or governance rule.
- **MINOR**: New principle or materially expanded section.
- **PATCH**: Clarifications and wording fixes.

Compliance is reviewed at plan time (Constitution Check) and at code review. Deviations MUST be
explicitly justified and recorded; unresolved violations block release.

**Version**: 1.0.0 | **Ratified**: 2026-07-14 | **Last Amended**: 2026-07-14
