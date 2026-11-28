# Contract: Authentication (Google / LinkedIn / Email) + Role Selection

## GET /auth/{provider}/redirect   (provider: google | linkedin)
Redirects to the provider's OAuth2/OIDC consent (via Laravel Socialite). No password stored (FR-170).

## GET /auth/{provider}/callback
Handles the OAuth callback:
- New user → create account + `social_accounts` row → redirect to role selection.
- Existing linked account → log in.
- Same verified email as an existing account → offer account linking.
**LinkedIn MVP**: login/sign-up only; NO profile import (clarification 5). Only consented, minimal
profile data (name, email) is read.

## POST /auth/register  &  POST /auth/login   (email + password)
Existing Fortify flows (from 001); email verification required.

## POST /auth/role   (auth: first-login user without a role) — FR-171
**Body**: `{ "role": "talent" | "hr" }`  ("looking for a job" → talent; "hiring" → hr)
**Response**: `200 { "role": "talent", "redirect": "/feed" }`
HR selection routes into the employer verification flow (FR-173).

## POST /auth/{provider}/link  /  DELETE /auth/{provider}/unlink  (auth)
Link/unlink a social account (FR-172). Unlink blocked if it would leave no login method.

## Security (FR-170–174)
OAuth2/OIDC only; no social passwords; RBAC; employer accounts require extra verification; CV access
logged; users can delete data incl. embeddings/AI-derived fields (GDPR).
