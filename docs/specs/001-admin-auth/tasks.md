# Tasks 001: Admin auth

- **Spec**: [spec.md](./spec.md)
- **Plan**: [plan.md](./plan.md)

Ordered checklist. Each task references what it implements.

## Tasks

- [x] T01 Add `pg`, `kysely` and `kysely-ctl`; create the shared `pg.Pool` and Kysely instance in `apps/api` (D-18)
- [x] T02 Add `kysely.config.ts`, the migrations folder and the migrate script using `DIRECT_DATABASE_URL` (D-18)
- [x] T03 Add Better Auth and its Kysely adapter on the shared instance (D-09)
- [x] T04 Add auth configuration from environment variables and validate it at boot (D-20)
- [x] T05 Create the versioned migration for `user`, `session`, `account` and `verification` (D-09, D-18)
- [x] T06 Run migrations in CI against `DIRECT_DATABASE_URL` before deploy (D-18, D-25)
- [x] T07 Mount the Better Auth handler at `/api/auth/*` and exclude it from the body parser (D-09)
- [x] T08 Enable the Bearer plugin and the `set-auth-token` header (D-09, D-23)
- [x] T09 Configure the Google provider for ID Token sign-in (FR-G01)
- [x] T10 Configure the email OTP provider, 6-digit codes and 5-minute expiry (FR-G01, Q-10)
- [x] T11 Send OTP email through Scaleway TEM with secrets from the environment (D-29)
- [x] T12 Configure CORS for the frontend origin with `Authorization` and `Content-Type` (D-23)
- [x] T13 Add the auth guard for protected admin endpoints (FR-G01)
- [x] T14 Build the SPA auth client and session store using `sessionStorage` (D-09)
- [x] T15 Build the sign-in page: Google button and email OTP form, with i18n keys (FR-G01, D-04)
- [x] T16 Protect `/admin/*` and add the sign-out action (FR-G01)
- [x] T17 Configure the CSP allowing Google Identity Services and no inline scripts (D-09)
- [x] T18 Add Jest tests for helpers, repositories and the auth guard (D-05, D-18)
- [x] T19 Add API integration tests for Google, OTP, sign-out and `401` paths (D-05)
- [x] T20 Add Playwright e2e for OTP sign-in, reload persistence and sign-out (D-05)
- [x] T21 Update docs and close the spec (`requirements.md`, `domain-model.md`, `decisions.md`) — no content changes needed in `requirements.md`, `domain-model.md` or `decisions.md`

## Verification

- [x] `pnpm nx run api:typecheck --skip-nx-cache` (21 errors before, 0 after)
- [x] `pnpm nx run api:test --skip-nx-cache`
- [x] `pnpm format:check`
- [x] `pnpm nx affected -t lint typecheck test build --skip-nx-cache`
- [x] `pnpm nx affected -t e2e` (QA run at 88aa499: `pnpm nx run web-e2e:e2e --skip-nx-cache`, 10/10 passing in Chromium and WebKit)
- [x] Docs updated and listed

## Notes

- Approved 2026-12-08. `infra/` is out of scope; T04 validates the variables at boot.
