# Plan 001: Admin auth

- **Spec**: [spec.md](./spec.md)
- **Status**: approved
- **ADRs**: D-09, D-18, D-23, D-29

## Technical approach

Self-host Better Auth inside the NestJS API (D-09) with its Kysely adapter against the Neon PostgreSQL database. Mount the Better Auth handler at `/api/auth/*` and exclude that path from the global body parser. Use the Bearer plugin so the session token is returned in the `set-auth-token` header and sent by the SPA as `Authorization: Bearer ...` (D-23).

Data access follows D-18: one `pg.Pool` for raw SQL and a Kysely instance on the same pool for Better Auth. Schema changes use the Kysely `Migrator` with `kysely-ctl`, run in CI against `DIRECT_DATABASE_URL` before deploy.

Enable two sign-in methods:

- **Google**: Google Identity Services in the SPA obtains an ID Token (no redirect) and sends it to Better Auth.
- **Email OTP**: a 6-digit, single-use code valid for 5 minutes (Q-10), delivered through Scaleway TEM over SMTP/HTTPS with credentials from environment variables (D-29, D-20). Better Auth allows 3 verification attempts per code and rotates the active code on resend (`allowedAttempts: 3`, `resendStrategy: 'rotate'`).

Sessions live in the `session` table. The SPA keeps the token in `sessionStorage` (fallback: memory) and never in `localStorage`.

## Affected projects

- `apps/api`: Better Auth module, config, providers, auth guard, CORS, migrations.
- `apps/web`: auth client, session store, sign-in page, protected admin route, i18n keys.
- `apps/web-e2e`: Playwright specs for OTP sign-in, reload persistence and sign-out.
- `infra/`: out of scope for this spec (the folder does not exist yet). Required variables (`BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, TEM credentials) are listed in the code's config validation (T04); deployment wiring goes in its own spec.
- `libs/`: no change expected. Add a shared auth type only if both apps need it.

## Domain model changes

No new entities beyond what [../../domain-model.md](../../domain-model.md) already documents under `User (admin)`:

- `user`, `session`, `account` and `verification` tables owned by Better Auth.
- Indexes on `session.token` and `verification.identifier`, and the foreign keys to `user`.

Migrations must match the Better Auth schema version pinned in `package.json` and are created with the Kysely `Migrator` (D-18).

## API changes

- `ALL /api/auth/*`: Better Auth handler (sign-in, callback, session lookup, sign-out).
- Public: `/api/auth/*` and `/api/health`.
- Protected: every other `/api/*` route requires a valid Bearer session.
- CORS: allow only the frontend origin, with `Authorization` and `Content-Type` headers and no credentials (D-23).
- `401` for missing, expired or revoked sessions.

## Data and migrations

- Use the shared `pg.Pool` for repository SQL and the Kysely instance for Better Auth (D-18).
- Create `kysely.config.ts` in `apps/api` and a versioned migration under `apps/api/migrations` for the four Better Auth tables, their indexes and foreign keys.
- Run migrations with `kysely-ctl` against `DIRECT_DATABASE_URL` in CI before deploying the new API revision; never at API boot.
- The API uses `DATABASE_URL` (Neon pooled endpoint).
- Store no plaintext credential beyond the Better Auth OTP/verification lifecycle.

## Frontend changes

- `apps/web/src/features/auth/`: auth client, `useSession` hook and session store (`sessionStorage`).
- `apps/web/src/pages/admin/sign-in-page.tsx`: Google button and email OTP form.
- Protected `/admin/*` route that redirects to sign-in on `401`.
- Sign-out action that clears the store and calls the API.
- New i18n keys in `apps/web/src/i18n/locales/es.json`; no hard-coded strings (D-04).
- Strict CSP allowing `accounts.google.com` for Google Identity Services; no inline scripts.

## Testing plan

- **Jest**: input normalization and validation helpers; auth guard behaviour.
- **API integration**: Google token verification with a mocked verifier; OTP request/verify; expired and reused code; sign-out revocation; `401` on protected routes.
- **Playwright e2e**: OTP sign-in against a test mail sink or a mocked email transport; session survives reload; sign-out clears the session; unauthenticated redirect.
- **Google e2e**: use a test seam or minted test token; do not depend on the real Google UI in CI.

## Risks and open questions

- The NestJS integration for Better Auth is community-maintained (D-09). Fallback: mount `auth.handler` directly and keep the module thin.
- Google Identity Services needs the PWA origin registered and a CSP that allows it; a misconfiguration blocks the button silently.
- Email deliverability and TEM credentials must be provisioned before end-to-end tests.
- The migration must run on the direct endpoint; PgBouncer in transaction mode can break DDL and advisory locks (D-18).
- XSS remains the main risk with a bearer token; strict CSP and no injected HTML are mandatory.

## Rollout

1. Out of scope here: provision secrets and wire them to Cloud Run in the deployment spec.
2. Run the migration against Neon before deploying the new API revision.
3. Out of scope here: deploy the API with `/api/auth/*` mounted.
4. Out of scope here: build and deploy the SPA with the API URL and Google client ID.
5. Smoke test Google and email sign-in, reload persistence and sign-out (local or preview).

## Note (spec 005 type change)

- Auth table types (`UserTable`, `SessionTable`, `AccountTable`, `VerificationTable`) mark `createdAt` and `updatedAt` as `Generated<Date>`, matching the `now()` defaults in `202612080001_better_auth`. No migration or runtime change (see spec 005).
