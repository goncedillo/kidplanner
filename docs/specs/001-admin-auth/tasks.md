# Tasks 001: Admin auth

- **Spec**: [spec.md](./spec.md)
- **Plan**: [plan.md](./plan.md)

Ordered checklist. Each task references what it implements.

## Tasks

- [ ] T01 Add `pg`, `kysely` and `kysely-ctl`; create the shared `pg.Pool` and Kysely instance in `apps/api` (D-18)
- [ ] T02 Add `kysely.config.ts`, the migrations folder and the migrate script using `DIRECT_DATABASE_URL` (D-18)
- [ ] T03 Add Better Auth and its Kysely adapter on the shared instance (D-09)
- [ ] T04 Add auth configuration from environment variables and validate it at boot (D-20)
- [ ] T05 Create the versioned migration for `user`, `session`, `account` and `verification` (D-09, D-18)
- [ ] T06 Run migrations in CI against `DIRECT_DATABASE_URL` before deploy (D-18, D-25)
- [ ] T07 Mount the Better Auth handler at `/api/auth/*` and exclude it from the body parser (D-09)
- [ ] T08 Enable the Bearer plugin and the `set-auth-token` header (D-09, D-23)
- [ ] T09 Configure the Google provider for ID Token sign-in (FR-G01)
- [ ] T10 Configure the email OTP provider, 6-digit codes and 5-minute expiry (FR-G01, Q-10)
- [ ] T11 Send OTP email through Scaleway TEM with secrets from the environment (D-29)
- [ ] T12 Configure CORS for the frontend origin with `Authorization` and `Content-Type` (D-23)
- [ ] T13 Add the auth guard for protected admin endpoints (FR-G01)
- [ ] T14 Build the SPA auth client and session store using `sessionStorage` (D-09)
- [ ] T15 Build the sign-in page: Google button and email OTP form, with i18n keys (FR-G01, D-04)
- [ ] T16 Protect `/admin/*` and add the sign-out action (FR-G01)
- [ ] T17 Configure the CSP allowing Google Identity Services and no inline scripts (D-09)
- [ ] T18 Add Jest tests for helpers, repositories and the auth guard (D-05, D-18)
- [ ] T19 Add API integration tests for Google, OTP, sign-out and `401` paths (D-05)
- [x] T20 Add Playwright e2e for OTP sign-in, reload persistence and sign-out (D-05)
- [x] T21 Update docs and close the spec (`requirements.md`, `domain-model.md`, `decisions.md`)

## Verification

- [ ] `pnpm nx affected -t lint` (not run in T21)
- [ ] `pnpm nx affected -t test` (not run in T21)
- [ ] `pnpm nx affected -t build` (not run in T21)
- [ ] `pnpm nx affected -t e2e` (not run in T21)
- [x] Docs updated and listed

## Notes

- Approved 2026-12-08. `infra/` is out of scope; T04 validates the variables at boot.
