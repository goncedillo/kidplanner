# Decisions

Architecture Decision Records (ADR). One entry per decision, with context, decision, alternatives and consequences.

Statuses:

- `proposed`: open, under discussion.
- `accepted`: decided and in effect.
- `superseded by D-XX`: replaced. The entry is kept for history; never delete it.

Rules:

- A new decision gets the next free `D-XX` ID.
- Changing an accepted decision means a new ADR that supersedes the old one.

## Index

| ID                                                                         | Title                                                        | Status             |
| -------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------ |
| [D-01](#d-01-monorepo-with-nx-and-pnpm)                                    | Monorepo with Nx and pnpm                                    | accepted           |
| [D-02](#d-02-frontend-stack)                                               | Frontend stack                                               | accepted           |
| [D-03](#d-03-backend-stack-and-persistence-boundary)                       | Backend stack and persistence boundary                       | accepted           |
| [D-04](#d-04-ui-language)                                                  | UI language                                                  | accepted           |
| [D-05](#d-05-testing-strategy)                                             | Testing strategy                                             | accepted           |
| [D-06](#d-06-ci-with-github-actions-and-nx-affected)                       | CI with GitHub Actions and `nx affected`                     | accepted           |
| [D-07](#d-07-database)                                                     | Database                                                     | accepted           |
| [D-08](#d-08-hosting-for-api)                                              | Hosting for the API                                          | accepted           |
| [D-09](#d-09-admin-authentication)                                         | Admin authentication                                         | accepted           |
| [D-10](#d-10-child-authentication)                                         | Child authentication                                         | accepted           |
| [D-11](#d-11-notifications)                                                | Notifications                                                | accepted           |
| [D-12](#d-12-image-and-file-storage)                                       | Image and file storage                                       | accepted           |
| [D-13](#d-13-linting)                                                      | Linting                                                      | accepted           |
| [D-14](#d-14-typescript-module-resolution)                                 | TypeScript module resolution                                 | accepted           |
| [D-15](#d-15-jest-config-format)                                           | Jest config format                                           | accepted           |
| [D-16](#d-16-e2e-browser-projects)                                         | E2E browser projects                                         | accepted           |
| [D-17](#d-17-pwa-icons)                                                    | PWA icons                                                    | proposed           |
| [D-18](#d-18-data-access-without-orm)                                      | Data access without ORM                                      | accepted           |
| [D-19](#d-19-database-backups)                                             | Database backups                                             | accepted           |
| [D-20](#d-20-portability-rules)                                            | Portability rules                                            | accepted           |
| [D-21](#d-21-frontend-hosting)                                             | Frontend hosting                                             | superseded by D-43 |
| [D-22](#d-22-dns-and-tls)                                                  | DNS and TLS                                                  | superseded by D-43 |
| [D-23](#d-23-api-url-without-custom-domain)                                | API URL without custom domain                                | superseded by D-43 |
| [D-24](#d-24-infrastructure-as-code)                                       | Infrastructure as code                                       | accepted           |
| [D-25](#d-25-boundary-between-infrastructure-and-releases)                 | Boundary between infrastructure and releases                 | superseded by D-49 |
| [D-26](#d-26-ci-authentication-without-long-lived-keys)                    | CI authentication without long-lived keys                    | accepted           |
| [D-27](#d-27-opentofu-instead-of-terraform)                                | OpenTofu instead of Terraform                                | accepted           |
| [D-28](#d-28-neon-terraform-provider)                                      | Neon Terraform provider                                      | accepted           |
| [D-29](#d-29-transactional-email-provider)                                 | Transactional email provider                                 | accepted           |
| [D-30](#d-30-spec-driven-development-workflow)                             | Spec-driven development workflow                             | accepted           |
| [D-31](#d-31-multi-agent-development-workflow)                             | Multi-agent development workflow                             | accepted           |
| [D-32](#d-32-git-prs-and-copilot-review)                                   | Git, PRs and Copilot review                                  | superseded by D-50 |
| [D-33](#d-33-pr-publish-gate-and-opt-in-cireview-watch)                    | PR publish gate and opt-in CI/review watch                   | accepted           |
| [D-35](#d-35-stitch-design-intake-and-traceability)                        | Stitch design intake and traceability                        | proposed           |
| [D-36](#d-36-per-agent-models-and-switchable-profiles)                     | Per-agent models and switchable profiles                     | superseded by D-39 |
| [D-37](#d-37-pipeline-efficiency-sized-runs-and-read-only-permissions)     | Pipeline efficiency: sized runs and read-only permissions    | proposed           |
| [D-38](#d-38-quota-failures-and-per-agent-model-switch)                    | Quota failures and per-agent model switch                    | proposed           |
| [D-39](#d-39-copilot-only-models-with-base-and-boost-profiles)             | Copilot-only models with base and boost profiles             | proposed           |
| [D-40](#d-40-budget-counts-active-work-not-wall-clock)                     | Budget counts active work, not wall-clock                    | proposed           |
| [D-41](#d-41-temporary-migration-skip-when-direct-database-url-is-missing) | Temporary migration skip when DIRECT_DATABASE_URL is missing | superseded by D-49 |
| [D-42](#d-42-credential-boundaries-for-infrastructure-pr-plans)            | Credential boundaries for infrastructure PR plans            | accepted           |
| [D-43](#d-43-production-domains-and-public-urls)                           | Production domains and public URLs                           | accepted           |
| [D-44](#d-44-backup-runner-and-transient-dump-storage)                     | Backup runner and transient dump storage                     | accepted           |
| [D-45](#d-45-api-custom-domain-through-a-cloudflare-worker-proxy)          | API custom domain through a Cloudflare Worker proxy          | rejected           |
| [D-46](#d-46-api-at-cloud-run-runapp-url-reinstates-d-23)                  | API at Cloud Run run.app URL (reinstates D-23)               | accepted           |
| [D-47](#d-47-web-custom-domain-managed-by-opentofu)                        | Web custom domain managed by OpenTofu                        | accepted           |
| [D-48](#d-48-google-oauth-client-id-from-a-github-variable)                | Google OAuth Client ID from a GitHub variable                | accepted           |
| [D-49](#d-49-single-production-release-workflow)                           | Single production release workflow                           | accepted           |
| [D-50](#d-50-drop-coderabbit-review)                                       | Drop CodeRabbit review                                       | accepted           |

---

## D-01: Monorepo with Nx and pnpm

- **Status**: accepted
- **Context**: web app and API must share types and domain logic.
- **Decision**: Nx workspace with pnpm. Applications in `apps/`, libraries in `libs/`.
- **Alternatives**: separate repositories (duplicated types, harder versioning); npm workspaces (no task graph or affected builds).
- **Consequences**: `nx affected` drives CI. Shared code lives in `libs/`.

## D-02: Frontend stack

- **Status**: accepted
- **Context**: installable PWA for Android and iOS, consistent design system.
- **Decision**: React + Vite, PWA via `vite-plugin-pwa`, HeroUI v3 with Tailwind v4, react-router, react-i18next.
- **Consequences**: HeroUI v3 does not accept `as` on components; use `onPress` with `useNavigate` for navigation.

## D-03: Backend stack and persistence boundary

- **Status**: accepted
- **Context**: API needs a clear structure and must not lock the project into a database yet.
- **Decision**: NestJS without an ORM. Persistence is behind repository interfaces (e.g. `PeriodsRepository`).
- **Consequences**: the database can be chosen later (D-07) without touching domain logic.

## D-04: UI language

- **Status**: accepted
- **Context**: target users are Spanish-speaking families.
- **Decision**: UI in Spanish by default, with i18n prepared for more languages. Strings live in locale files. Code and documentation are in English.
- **Consequences**: no hard-coded UI strings in components.

## D-05: Testing strategy

- **Status**: accepted
- **Decision**: Playwright for UI e2e. Jest only for utilities and pure logic. Unit and integration tests for the API.
- **Consequences**: business rules such as BR-01 are covered by Jest in `libs/shared/domain`.

## D-06: CI with GitHub Actions and `nx affected`

- **Status**: accepted
- **Decision**: GitHub Actions workflow runs typecheck, test, build and e2e on affected projects only.
- **Consequences**: lint is not in CI yet (see D-13).

## D-07: Database

- **Status**: accepted
- **Context**: the domain is relational (groups, children, tasks, assignments, completions, results). Period closing requires aggregate queries. Hosting must be free or near free for an early-stage product.
- **Decision**: PostgreSQL on Neon Free, region Frankfurt (`aws-eu-central-1`). Connection through Neon's pooled endpoint.
- **Alternatives**:
  - Cloud SQL (GCP): no free tier; billed per running instance, even when idle.
  - SQLite: weaker for concurrent multi-user access and for hosting.
  - Firestore: NoSQL, does not fit the relational model.
  - Aiven for PostgreSQL: official provider and a 1 GB free plan, but the free plan does not let you choose the cloud or region and has no connection pooling (`max_connections=20`). It breaks EU data residency (NFR-06).
  - Supabase: official provider, 500 MB free and EU regions, but free projects pause after 7 days of inactivity and require a manual restore. Bad fit for a weekly-use app.
  - CockroachDB Cloud: no free tier for organizations created after 2026-09-15, and it is not PostgreSQL (documented compatibility gaps).
- **Consequences**:
  - Neon Free limits: 1 GB storage, scale to zero after 5 minutes idle, 6 hours of restore history. Backups are covered by D-19.
  - Neon runs on AWS, not GCP, so the database and the API are on different clouds. Latency Madrid to Frankfurt is acceptable; to be measured.
  - Schema migrations are versioned in the repository (see D-18).

## D-08: Hosting for the API

- **Status**: accepted
- **Context**: the API is a long-running NestJS process. It must scale to zero, stay in the EU, and avoid vendor lock-in (see D-20).
- **Decision**: the API is packaged as a Docker image and runs on Google Cloud Run in region `europe-southwest1` (Madrid), which is Tier 1 pricing. Scaling uses `max-instances` as a cost guardrail. Budget alerts are configured in GCP.
- **Alternatives**:
  - Vercel or Netlify functions: fit serverless functions, not a long-running NestJS server; adds an adapter layer and vendor coupling.
  - Azure Container Apps: same free tier model and an EU region; kept as the fallback if we move providers.
  - AWS Lambda: needs a handler adapter around NestJS and a 6-month free plan (AWS Free plan credits).
  - Cloud Run in `europe-west1` (Belgium) or `europe-west3` (Frankfurt): Tier 1 for Belgium, Tier 2 for Frankfurt; Madrid is closer to the users.
- **Consequences**:
  - Cloud Run does not offer a hard spending cap. Mitigation: `max-instances`, budget alerts and IaC-managed limits (D-24).
  - Cloud Run custom domain mapping is not available in Madrid and is in preview. Not used (see D-23).
  - Cold starts are possible. `min-instances=0` in dev; `min-instances=1` in prod only if it becomes a problem.

## D-09: Admin authentication

- **Status**: accepted
- **Context**: admins sign in with Google or email (FR-G01, Q-10). Children use a separate code (D-10). Authentication must keep minor-related data in the EU (NFR-06, NFR-07), remain portable (D-20) and use a token sent in `Authorization` (D-23).
- **Decision**: self-host Better Auth (MIT) inside the NestJS API with its built-in Kysely adapter against the same Neon PostgreSQL database. Admins sign in either with a Google ID Token obtained through Google Identity Services (no redirect) or with a 6-digit email OTP valid for 5 minutes. Sessions are stored in the `session` table; the Bearer plugin returns the session token in the `set-auth-token` header and the SPA sends it as `Authorization: Bearer ...`. The token is kept in memory or `sessionStorage`, never in `localStorage`; a strict CSP is required. Transactional email is sent through Scaleway TEM (D-29).
- **Alternatives**:
  - Managed provider (Auth0, Logto, Clerk, Firebase Auth): less auth code, but identity data lives outside our database, EU residency is limited or absent (Clerk and Firebase Auth are US-only) and vendor lock-in conflicts with NFR-06 and D-20.
  - Passport with custom JWT and OTP: mature and familiar in NestJS, but session storage, rotation, revocation, OTP lifecycle, rate limiting and OAuth state all have to be implemented and audited by us.
  - Lucia (deprecated) and Auth.js (security-only maintenance under Better Auth since 2025): not chosen for a new project.
  - Cross-site cookies or OAuth redirects: rejected because the frontend and the API are on different domains (D-23).
- **Consequences**:
  - Better Auth owns the `user`, `session`, `account` and `verification` tables; their schema is versioned with our migrations (see domain-model.md).
  - The NestJS integration package is community-maintained. The alternative is mounting `auth.handler` directly and excluding `/api/auth/*` from the global body parser.
  - The Google OAuth client registers the PWA origin as an authorized JavaScript origin; no `redirect_uri` flow is used.
  - CORS allows the frontend origin with `Authorization` and `Content-Type` headers and no credentials.
  - XSS is the main risk: strict CSP, hashed assets, no inline scripts and no injected HTML.
- **Open impact**: group roles are settled by Q-04 and Q-05 (owner and member, FR-G04 to FR-G06).

## D-10: Child authentication

- **Status**: accepted
- **Context**: children sign in with a code generated by the admin (FR-K01). The code is the only credential (BR-05), permanent and rotatable (Q-06, BR-06), and the child has no user account (NFR-07). Families must not be forced to re-enter the code periodically; authentication must stay portable (D-20), use the `Authorization` header across two domains (D-23) and keep minors' data in the EU (NFR-06).
- **Decision**:
  1. **Code**: 12 characters from Crockford base32 (digits `0-9` and letters `A-Z` except `I`, `L`, `O`, `U`: 32 symbols, about 60 bits of entropy), generated with a CSPRNG and grouped as `XXXX-XXXX-XXXX`. Before hashing, normalize to uppercase, remove separators and map `O`→`0`, `I`/`L`→`1`. Store only the SHA-256 hash in `Child.loginCodeHash` (unique); show the plaintext code once when creating or rotating it. A lost code is regenerated by an admin (FR-C04).
  2. **Sign-in**: the API receives the code, looks it up by hash and issues an opaque token (`kid_` prefix plus 32 random bytes in base64url). Only the SHA-256 `tokenHash` is stored, in a new `child_session` table together with `childId`, `createdAt`, `lastUsedAt` and `expiresAt`. The token is returned once in the response body and sent by the SPA as `Authorization: Bearer ...`. Rotating the code deletes all sessions of the child immediately (BR-06); sign-out deletes the current session.
  3. **Session lifetime**: sliding window of one year of inactivity, renewed on every authenticated request. No refresh token. Expired rows are pruned opportunistically on sign-in and rotation, with no scheduled job (D-20).
  4. **Storage**: the child token is kept in `localStorage` and cleared on sign-out or a `401` response. This is an explicit exception to D-09's in-memory/`sessionStorage` rule, limited to child sessions: closing the PWA must not force the child to ask an admin for the code again. Mitigations: strict CSP, no third-party scripts, no injected HTML (no `dangerouslySetInnerHTML`) and hashed Vite assets. No other credential is stored on the device.
  5. **Failed attempts**: per code hash and source IP, five failures in 15 minutes return `429` with `Retry-After`; counters live in the database, are short-lived and are not kept as child profile data (NFR-07). There is no permanent lockout, so an attacker cannot block a child.
- **Alternatives**:
  - Reusing Better Auth's `session` table: would require a synthetic `user` row for the child, contradicting BR-05 and the minimal-data rule (NFR-07).
  - Stateless JWT: cannot revoke existing tokens immediately when a code is rotated (BR-06) without a database check on every request.
  - `sessionStorage` as in D-09: the token disappears when the PWA is closed, reintroducing periodic sign-in.
  - HttpOnly cross-site cookies: would supersede D-23 and need extra Worker code in front of the static frontend.
  - Storing the code in plaintext or encrypting it with an app key: a database leak exposes every child's credential, or adds key management with no benefit against XSS.
  - Shorter codes: below 60 bits of entropy weaken NFR-05.
- **Consequences**:
  - Child authentication sits behind an interface, separate from the Better Auth admin sessions (D-20).
  - New `child_session` table and a database-backed failed-attempt counter are added to the versioned migrations (D-18).
  - The admin UI shows the code once with a copy action; no screen can re-display it, so rotation is the recovery path.
  - XSS is the main residual risk: with `localStorage` an injected script could read the token, so CSP and output escaping are mandatory and revocation contains a stolen token. Confirm how the CSP header is served from the static frontend (D-21); a minimal Worker may be needed.
  - Tests cover code generation/normalization (Jest) and sign-in, rotation and persistence flows (Playwright), referencing D-10, BR-06 and NFR-05.

## D-11: Notifications

- **Status**: accepted
- **Context**: admins are notified when a child completes a task (FR-T05); kids are notified when a task is approved (FR-K05).
- **Decision**: Web Push with VAPID keys, no external provider. The backend sends notifications with `web-push` and stores subscriptions in the database.
- **Alternatives**:
  - Firebase Cloud Messaging: free, but couples notifications to Google Cloud. Can be added later behind the same interface.
  - In-app notifications only: kept as a fallback, since Web Push on iOS requires the PWA to be installed.
- **Consequences**:
  - On iOS, notifications work only when the PWA is installed to the home screen (iOS 16.4 or later).
  - Notification delivery sits behind a `NotificationProvider` interface, following D-20.
  - VAPID keys are secrets, managed outside the repository (D-26).

## D-12: Image and file storage

- **Status**: accepted
- **Context**: no functional requirement involves uploading or serving user images or files. The PWA build output is already served as static assets by Cloudflare Workers Static Assets (D-21), with no bucket and no per-request cost. Any future file storage must keep data in the EU (NFR-06) and avoid a vendor SDK in the API request path (D-20).
- **Decision**: do not create an object storage bucket for user files. Revisit only if a new FR requires uploads, or when implementing backups (D-19).
- **Alternatives**:
  - Cloudflare R2: 10 GB-month of Standard storage, 1 million Class A and 10 million Class B operations per month, and free egress; the `eu` jurisdiction guarantees EU residency; S3-compatible API; same Cloudflare account and OpenTofu provider as D-21 and D-24. It requires a payment method even inside the free tier, and the jurisdiction cannot be changed after creation. Candidate for future uploads and backups.
  - Google Cloud Storage: the Always Free limits of 5 GB-month and 55,000 operations apply only to `us-east1`, `us-west1` and `us-central1`; an EU bucket would be billed for storage and egress, conflicting with the free-tier goal and EU residency (NFR-06). Its GCS bucket remains reserved for OpenTofu remote state (D-24).
  - Serving uploads from the repository or the SPA build: not applicable; there is no upload flow, and static build assets are already covered by D-21.
- **Consequences**:
  - No new vendor, secret or infrastructure resource now; no change to requirements or the domain model.
  - If R2 is added later, define it with `cloudflare_r2_bucket` and `jurisdiction = "eu"` in `infra/` (D-24), add `Workers R2 Storage Write` to the Cloudflare token scope (D-26), and access it through the S3-compatible EU endpoint (D-20).
  - Backups are defined by D-19: a private R2 bucket with `jurisdiction = "eu"` and a 30-day lifecycle expiration. Object versioning is not required.

## D-13: Linting

- **Status**: accepted
- **Context**: ESLint was not configured, so CI did not run lint and formatting was only enforced by Prettier. The workspace uses Nx 24, ESLint 10 (flat config only) and TypeScript 6.0.
- **Decision**:
  - ESLint 10 with a root `eslint.config.mjs` shared by all projects, registered through `@nx/eslint/plugin`; CI runs `nx affected -t lint` with `--max-warnings 0`.
  - Prettier owns formatting. ESLint does not enable formatting rules, and `eslint-config-prettier` is applied last.
  - Use `typescript-eslint` recommended rules, plus React hooks and React Refresh in `apps/web`. Type-aware rules are deferred.
  - Add a small set of Standard-like quality rules: `eqeqeq`, `no-var`, `prefer-const` and `object-shorthand`.
- **Alternatives**:
  - `eslint-config-standard`: its last release targets ESLint 8 and the eslintrc format, which ESLint 10 removed. Not viable.
  - `neostandard` with `noStyle`: valid successor with a larger rule set, but it adds a dependency and more rules than needed now. It can replace the curated rules later.
  - Full Standard style: conflicts with Prettier on semicolons and function spacing, and would force reformatting the codebase or dropping Prettier.
  - No linting: rejected; type, hook and import errors would only surface during builds.
- **Consequences**:
  - `pnpm format:check` runs in CI. The first Prettier pass reformats existing files.
  - Generated directories (`dist`, `coverage`, `out-tsc`, `.nx`), agent skill docs and the lockfile are ignored.
  - Nx 24 inferred lint tasks run from the project root. `targetDefaults.lint` sets `cwd` and `command` so ESLint runs from the workspace root and the shared config resolves consistently.
  - Type-aware rules (`no-floating-promises` and similar) are deferred until the TypeScript project layout is settled (D-14, D-18).
  - Pre-commit hooks are not included. Husky and lint-staged can be added later.

## D-14: TypeScript module resolution

- **Status**: accepted
- **Context**: the Nx template used `nodenext`, which broke loading Jest TypeScript configs (`TS5110`, `TS5107`).
- **Decision**: `tsconfig.base.json` uses `module: esnext` and `moduleResolution: bundler`.
- **Consequences**: revisit for the API before production. It may need `nodenext` for runtime resolution.

## D-15: Jest config format

- **Status**: accepted
- **Decision**: `jest.config.cjs` (CommonJS) instead of `.cts`, to avoid compiling the config with ts-node.

## D-16: E2E browser projects

- **Status**: accepted
- **Decision**: Playwright projects Pixel 7 (Android Chromium) and iPhone 14 (iOS WebKit).

## D-17: PWA icons

- **Status**: proposed
- **Context**: current icons are generated placeholders (white circle on blue).
- **Decision pending**: replace with the final design.

## D-18: Data access without ORM

- **Status**: accepted
- **Context**: D-03 forbids an ORM, but the repository layer still needs clear SQL and versioned migrations. D-09 already requires Kysely for Better Auth's Kysely adapter, so Kysely is part of the stack regardless.
- **Decision**:
  1. **Repositories**: raw SQL through a single `pg.Pool`. Each repository is a thin implementation behind its interface (D-03). No query builder and no ORM in the repository layer.
  2. **Better Auth**: a Kysely instance built on the same `pg.Pool` for Better Auth's Kysely adapter (D-09). Kysely is not used as the general query layer.
  3. **Migrations**: Kysely `Migrator` driven by `kysely-ctl`, with migration modules in `apps/api/migrations`, ISO 8601 prefixes and `up`/`down`. Raw SQL is allowed inside migrations with the `sql` tag.
  4. **Connections**: `DATABASE_URL` (Neon pooled endpoint) for the API; `DIRECT_DATABASE_URL` (direct endpoint) for migrations and backups. DDL and advisory locks are not reliable through PgBouncer in transaction mode.
  5. **Execution**: CI runs the migrations against the direct endpoint before deploying the new API revision (D-25). Migrations never run at API boot.
  6. **Portability**: only standard PostgreSQL SQL; no Neon-specific features (D-20).
  7. **Testing**: repository integration tests against a real PostgreSQL in CI, since raw SQL is not checked by the type system.
- **Alternatives**:
  - Kysely query builder for every repository: compile-time safety, but a larger abstraction than the repository layer needs.
  - `node-pg-migrate`: mature, SQL-first migrations, but a second database tool on top of the Kysely that D-09 already requires.
  - `dbmate`: plain `.sql` migrations with an external binary; less integrated with the Node stack.
  - An ORM: forbidden by D-03.
- **Consequences**:
  - Kysely is the only database toolkit besides `pg`; no second migration dependency.
  - Two connection strings (`DATABASE_URL`, `DIRECT_DATABASE_URL`) must be configured per environment.
  - Pool sizing is configurable per Cloud Run instance through environment variables (D-07).
  - Repositories are plain functions with explicit row types and parameterized `pg` queries.

## D-19: Database backups

- **Status**: accepted
- **Context**: Neon Free keeps only 6 hours of restore history. Minors' data must be recoverable (NFR-07) and backups must stay in the EU (NFR-06). D-12 leaves Cloudflare R2 as the preferred backup target.
- **Decision**:
  1. A GitHub Actions workflow runs daily at 03:00 UTC and takes `pg_dump -Fc --no-owner --no-privileges` with a `postgres:17` image against the direct Neon endpoint (D-18).
  2. The `DATABASE_URL` is read from GCP Secret Manager through Workload Identity Federation, not stored as a long-lived GitHub secret (D-26).
  3. The dump is encrypted with `age` before upload. The public key lives in the repository; the private key is kept in GCP Secret Manager and is required to restore.
  4. The encrypted dump is uploaded to a private Cloudflare R2 bucket with `jurisdiction = "eu"` (D-12, NFR-06) through the S3-compatible API. R2 credentials are scoped tokens stored as GitHub secrets (D-26).
  5. Retention is 30 days: an R2 lifecycle rule deletes every object older than 30 days, so storage stays small. There is no long-term monthly tier; it can be added later without changing the rest.
  6. A monthly workflow restores the latest dump into a `postgres:17` service container in the runner and runs sanity counts on the key tables.
  7. The bucket, the lifecycle rule and the credentials are defined in `infra/` (D-24).
- **Alternatives**:
  - Neon point-in-time restore only: 6 hours, insufficient as the only recovery path.
  - Google Cloud Storage in an EU region: not covered by the free tier (D-12).
  - Manual backups: not reproducible and conflict with D-24.
  - Relying only on R2 server-side encryption: simpler, but weaker for minors' data; `age` adds end-to-end encryption.
  - Keeping monthly copies: more history, but the chosen retention is 30 days to keep storage small.
- **Consequences**:
  - RPO is 24 hours and RTO is minutes; acceptable for a weekly-use family app.
  - `pg_dump` major version is pinned with the `postgres:17` image and must match the Neon database major version.
  - A deletion request cannot purge immutable backups immediately; the 30-day retention window bounds how long deleted data can remain (NFR-07).
  - GitHub Actions scheduled workflows are disabled after 60 days without repository activity. The workflow must be monitored; production can move to Cloud Scheduler plus a Cloud Run Job without changing the backup format.
  - Storage and cost stay near zero: dumps are small and the bucket expires objects after 30 days.
- **Dependencies**: requires the `infra/` scaffold (D-24), which does not exist yet.

## D-20: Portability rules

- **Status**: accepted
- **Context**: the project may move providers (Neon, Cloud Run, Cloudflare) later.
- **Decision**:
  1. The API is a standard Node.js process inside a Docker image, with no provider SDK in the request path.
  2. All configuration comes from environment variables. Secrets are injected by the platform.
  3. The API keeps no local state: no local disk writes and no in-process scheduled jobs that must survive restarts.
  4. Only standard PostgreSQL SQL. Migrations live in the repository. No Neon-only features.
  5. Auth and notifications sit behind interfaces (see D-09, D-11).
  6. The frontend is a static build. Its API URL comes from build-time configuration.
- **Consequences**: moving provider means changing infrastructure code and CI, not application code.

## D-21: Frontend hosting

- **Status**: superseded by D-43
- **Decision**: the PWA is deployed as static assets on Cloudflare Workers (Workers Static Assets) with `not_found_handling = "single-page-application"`.
- **Alternatives**:
  - Cloudflare Pages: same free tier and Git integration; Cloudflare documents Workers as the primary platform for new projects.
  - Firebase Hosting: 10 GB of transfer per month in the free tier; the site is disabled after that.
  - Vercel or Netlify: viable, but adds a platform we do not otherwise need.
- **Consequences**: requests for static files are free and unlimited. Only requests that run Worker code count toward the Workers free quota. No Worker code is needed for the SPA. D-43 supersedes the implicit `*.workers.dev` public-hostname choice: the custom domain is `my.kidplanner.app`, while the generated `workers.dev` hostname remains only as a fallback.

## D-22: DNS and TLS

- **Status**: superseded by D-43
- **Decision**: the domain's DNS zone is managed in Cloudflare. TLS certificates are issued and renewed automatically: Cloudflare for the frontend hostname, Google for `*.run.app`.
- **Consequences**: no certificates are managed by hand. Registration of the domain is an annual cost only. D-43 records the owned production hostnames and the TLS/DNS verification steps that replace the `*.run.app` assumption.

## D-23: API URL without custom domain

- **Status**: superseded by D-43
- **Decision**: the web app calls the API at the Cloud Run `*.run.app` URL, configured at build time. CORS allows only the frontend origin. Authentication uses an `Authorization` header, not cross-site cookies.
- **Alternatives** (only if a custom API domain is needed later):
  - Global external Application Load Balancer with a serverless NEG (roughly 18 USD per month base cost).
  - Firebase Hosting rewrite of `/api/**` to Cloud Run (same origin, but 10 GB transfer limit and Firebase terms).
  - Cloud Run domain mapping: rejected; preview only and not available in Madrid.
- **Consequences**: no load balancer in the first version. Cloudflare proxying in front of `run.app` is not possible without one of the alternatives above. D-43 supersedes this public URL and changes the custom-domain direction while retaining Cloud Run as the API runtime.

## D-24: Infrastructure as code

- **Status**: accepted
- **Decision**: all durable infrastructure is defined as code under `infra/`, using OpenTofu (D-27):
  - Google Cloud: Cloud Run service, Artifact Registry, Secret Manager, IAM, budgets.
  - Cloudflare: DNS zone records, the Worker and its custom domain, zone settings.
  - Neon: project and branch, through the Neon provider (D-28).
- **Layout**:
  - `infra/bootstrap/`: remote state bucket and project APIs. Applied rarely, by hand.
  - `infra/modules/`: reusable modules per platform.
  - `infra/envs/prod/` (and later `dev/`): one root per environment with its own state.
- **State**: remote state in a versioned Google Cloud Storage bucket with restricted access. Provider versions are pinned and the lock file is committed.
- **Consequences**:
  - Cloudflare provider v5.x. v5 renamed resources compared with v4; upgrades are reviewed with `plan`.
  - Neon provider choice and its migration path are in D-28.
  - Secrets must not be stored in plain text in state. The state bucket is private and encrypted; secret values are created outside the IaC when possible.

## D-25: Boundary between infrastructure and releases

- **Status**: superseded by D-49
- **Decision**: infrastructure code (D-27) owns infrastructure. CI owns releases:
  - Container image: built and pushed to Artifact Registry by CI; the IaC ignores the image field of the Cloud Run service after creation, and CI deploys the new revision.
  - Frontend assets: built by Nx and deployed by CI with `wrangler deploy`. The IaC manages the Worker's domain and settings, not its code.
- **Alternatives**:
  - The IaC applies every release (CI runs `apply` with the new image digest and asset directory): single writer, but slower plans and more state churn.
- **Consequences**: each field has a single owner. Drift is avoided by `ignore_changes` on release-owned fields and documented in the module.

## D-26: CI authentication without long-lived keys

- **Status**: accepted
- **Context**: GitHub Actions needs access to Google Cloud, Cloudflare and Neon for plan, apply and deploy.
- **Decision**:
  - Google Cloud: Workload Identity Federation from GitHub OIDC. No service account JSON keys.
  - Cloudflare: scoped API token (DNS, Workers scripts, zone settings) stored as a GitHub secret.
  - Neon: API key stored as a GitHub secret, only if the Neon provider is used.
- **Consequences**:
  - CI runs `plan` on pull requests and `apply` on `main` behind a manual approval gate. D-42 narrows this PR-plan wording: only owner-actor, same-repository PRs receive a credentialed plan; forks and other actors receive credential-free checks only. D-26 remains accepted.
  - The Cloudflare token and the Neon API key are rotated manually. WIF credentials are short-lived.

## D-27: OpenTofu instead of Terraform

- **Status**: accepted
- **Context**: D-24 chose infrastructure as code but left the tool open between Terraform and OpenTofu.
- **Decision**: use OpenTofu as the IaC tool for everything in `infra/`. This supersedes the tool choice in D-24 and D-25; the rest of both decisions stays in effect.
- **Rationale**:
  - OpenTofu is MPL-2.0 and governed by the Linux Foundation; Terraform moved to the BUSL license in 1.6.
  - OpenTofu uses the same HCL, backends (including GCS), state format and provider protocol as Terraform.
  - Every provider this project needs is mirrored in `registry.opentofu.org`: `hashicorp/google` 8.10.0, `cloudflare/cloudflare` 5.28.1, `kislerdm/neon` 0.18.0, `cyrilgdn/postgresql` 1.27.0 and `hashicorp/random` 3.9.1 (checked 2026-11-09).
- **Risks**:
  - `kislerdm/neon` declares Terraform >= 1.14.x in its README while OpenTofu is at 1.13.9. The provider is built with `terraform-plugin-framework` 1.14.1, so this looks like a documentation mix-up, but it is unverified.
  - Fewer examples and less tooling than Terraform.
- **Consequences**:
  - The bootstrap applies `tofu init` and `tofu plan` with the Neon provider before creating any resource. If the provider fails, fall back to Terraform 1.17.1; the configuration does not change.
  - CI uses `opentofu/setup-opentofu` and the OpenTofu registry. The lock file is committed.

## D-28: Neon Terraform provider

- **Status**: accepted
- **Context**: D-24 requires managing the Neon project as code, but Neon has no published official provider yet.
- **Decision**: pin `kislerdm/neon` v0.18.0. Neon documents and sponsors this provider, and it is mirrored in the OpenTofu registry.
- **Rationale**:
  - `neondatabase/terraform-provider-neon` already exists as a repository (moved 2026-11-07, tag `v0.19.0-beta.0`) but is not published in the Terraform or OpenTofu registries (checked 2026-11-09).
  - `kislerdm/neon` has about 1.5M downloads and is the provider Neon's own documentation uses.
- **Consequences**:
  - When the official provider is published, migrate with `tofu init`, `import` blocks and a reviewed `plan`.
  - Never run `init -upgrade` in CI or in auto-approved pull requests: provider schema changes can replace resources and lose data.
  - If the Neon provider causes problems at bootstrap, create the Neon project manually and let the IaC manage only the secret and the connection string.

## D-29: Transactional email provider

- **Status**: accepted
- **Context**: Better Auth must send 6-digit sign-in OTPs (D-09, Q-10). The provider must keep data in the EU (NFR-06, NFR-07), stay cheap at admin-scale volume and avoid mixing authentication mail with marketing.
- **Decision**: use Scaleway Transactional Email (TEM), Essential plan: 300 emails per month included, then €0.25 per 1,000. Email content, metadata, logs and backups stay in `fr-par` (Paris). Send through SMTP or HTTPS with credentials injected as environment variables and managed as secrets (D-26), without a vendor SDK in the request path (D-20).
- **Alternatives**:
  - Brevo: 300 emails per day and EU hosting, but it is a marketing suite and its subprocessor list includes US services such as Cloudflare.
  - Mailjet: 6,000 emails per month and EU datacenters (Frankfurt, Belgium), but its Sinch parent may name US entities in its terms. The extra 5,700 emails per month would save about €1/month at Scaleway overage rates, which is not material at this scale.
  - Self-hosted SMTP server: rejected because of poor deliverability and operational cost.
- **Consequences**:
  - One more vendor account and one API key secret (D-26).
  - OTP volume is far below the included quota; usage monitoring is optional.
  - TEM is transactional only: marketing email is forbidden by the provider terms.

## D-30: Spec-driven development workflow

- **Status**: accepted
- **Context**: features need a shared, reviewable definition before code. The project already keeps requirements, the domain model and ADRs in `docs/`, but there was no per-feature place to describe intent, plan and execution, so design moved between chat, issues and code and was easy to lose.
- **Decision**: adopt a lightweight spec-driven development workflow. Every feature gets a numbered folder under `docs/specs/` (`NNN-<slug>`) with `spec.md` (intent, scope and acceptance criteria), `plan.md` (technical approach) and `tasks.md` (ordered checklist), copied from `docs/specs/_template/`. Specs reference `FR-*` / `BR-*` / `NFR-*` / `Q-*` and never duplicate or invent them. Status lifecycle: `draft`, `approved`, `in-progress`, `done`, `superseded by NNN-<slug>`. The workflow is enforced by `AGENTS.md` and the `sdd-workflow` skill.
- **Alternatives**:
  - GitHub Spec Kit (`constitution` → `specify` → `clarify` → `plan` → `tasks`): mature and widely used, but adds tooling and a second source of truth next to `docs/`.
  - OpenSpec: strong for living specs and deltas, but another directory and CLI to maintain.
  - Kiro-style `requirements.md` / `design.md` / `tasks.md` per feature: close to this decision, but the naming would duplicate `requirements.md`.
  - No formal workflow: rejected; intent and decisions drift into chat and are lost.
- **Consequences**:
  - Every feature has a reviewable spec and an ordered task list; implementation status is visible in the repository.
  - `requirements.md`, `domain-model.md` and `decisions.md` remain the source of truth; specs add scenarios, plans and tasks only.
  - Small changes now pay a small documentation cost; a trivial fix may skip a spec when no requirement, rule or entity changes.
  - The specs index must be kept in sync when specs are added, closed or superseded.

## D-31: Multi-agent development workflow

- **Status**: accepted (the PR ending is superseded by D-33 and the budget clause by D-40; the rest stands)
- **Context**: the SDD workflow (D-30) defines what to build, but execution still depends on a single agent that plans, codes, reviews and tests in one context. That hides handoffs, allows unbounded review loops and makes quality depend on the agent's mood. We also want explicit human control points and an optional autonomous mode.
- **Decision**: orchestrate feature work with an `orchestrator` primary agent and five subagents (`planner`, `coder`, `reviewer`, `qa`, `designer`) invoked through the `task` tool. The `/feature NNN` command starts the pipeline `planner → (designer) → coder → reviewer → qa → draft PR`; only the orchestrator talks to the user, through `question`, and each stage ends in a gate (`advance`, `auto the rest`, `repeat with changes`, `stop`). Guardrails: `--max-iterations` defaults to 2 per loop; `--auto` never goes past a draft PR and forces a gate every `--gate-every` stages (default 3) and before destructive actions; `--budget-minutes` stops the run when exhausted; non-blocking missing answers are recorded as assumptions in auto, blocking ones stop the run. Read-only roles (`planner`, `reviewer`, `qa`, `designer`) have `edit: deny`; only `coder` and the orchestrator edit. The detailed protocol lives in the `feature-pipeline` skill; permissions and the Playwright MCP live in `opencode.json`.
- **Alternatives**:
  - A single agent with an internal checklist: rejected; no isolation, no enforced read-only review and no per-stage evidence.
  - Separate scripts or CI-only orchestration: rejected; cannot ask the user, read designs or reason about specs.
  - External orchestration (LangGraph or similar): rejected for now; adds a runtime and duplicates opencode's agent and tool model.
- **Consequences**:
  - Every feature run has explicit handoffs, iteration limits and a visible run log.
  - The team must restart opencode after changing agents or config; running sessions keep the old config.
  - Model cost grows with subagents; the budget and iteration limits bound it.
  - PR-2 adds the Git/PR and Copilot review rules (D-32) and the PR publish gate (D-33); PR-3 adds the board and the Stitch intake (D-34, D-35). (Updated by D-33.)

## D-32: Git, PRs and Copilot review

- **Status**: superseded by D-50
- **Context**: D-31 defines a multi-agent pipeline that ends at a draft PR. Without a shared Git/PR convention, evidence and docs vary per change, and review depends on the author. We want an independent first pass and hard gates that still let a solo maintainer merge.
- **Decision**:
  - One branch per feature or slice, named `feat/NNN-<slug>`, `fix/NNN-<slug>` or `chore/<slug>`, from `main`. When a parent PR is open, branch from it and retarget to `main` after the parent merges.
  - Trivial fixes: D-30 lets a trivial fix skip a spec, so the PR template spec line may read `not applicable: trivial fix (D-30)`. This is the rule, not an exception to be argued per PR.
  - Conventional English commit messages; small focused commits; no secrets. Agents may push branches and open draft PRs, never merge and never force push.
  - Every PR uses `.github/pull_request_template.md`: spec link, ADRs, related IDs, changes, tests and evidence, docs updated, risks and rollback. The feature pipeline writes its run state in the PR description.
  - CI from `.github/workflows/ci.yml` is the gate: format, affected lint/typecheck/test/build and affected e2e must pass before merge.
  - Repository ruleset `PRs` targets `~DEFAULT_BRANCH` and enforces: pull request required, no branch deletion, no non-fast-forward, the check `Lint, test, build y e2e (affected)` required, resolved review threads and `copilot_code_review` on every push. Draft PRs are not reviewed by Copilot.
  - The review stack is CI, Copilot review and the internal `reviewer` agent. CodeRabbit is not part of the workflow (D-50).
  - Copilot review is advisory: findings are triaged like human comments and never replace the human merge decision. The `reviewer` agent and Copilot are complementary.
  - `.github/copilot-instructions.md` gives Copilot the project context, sources of truth, conventions and review focus.
  - The repository has a solo maintainer, so required human approvals are `0`; the human merge action is the gate. If a second maintainer joins, raise the required approvals to one.
- **Alternatives**:
  - Humans-only review: slower and inconsistent.
  - Third-party review bots: extra cost and integration; Copilot is already available.
  - Auto-merge: rejected; the human merge is the control point.
  - Classic branch protection: replaced by rulesets, which support Copilot review and clearer conditions.
- **Consequences**:
  - PRs have consistent evidence and docs; CI and Copilot catch issues earlier.
  - Solo work stays mergeable; the maintainer still reviews and merges manually.
  - Copilot review needs Copilot access and AI credits; if unavailable, that rule is inert and the remaining gates still apply.
  - Branch names and the PR template are part of the workflow; the pipeline and contributors must follow them.

## D-33: PR publish gate and opt-in CI/review watch

- **Status**: accepted
- **Context**: D-31 ends the pipeline at a draft PR and D-32 makes Copilot review advisory, but the pipeline still created the PR before the user approved and waited for CI and reviews by default. That removes control over publication and slows the handoff: a human may not be ready to publish, and the run may not want to sit waiting on CI and AI reviewers.
- **Decision**:
  - Separate implementation from publication. The coder implements, writes tests, runs the affected checks, commits and pushes the branch, but does not open a PR. It returns `pr_title`, `pr_body`, `base_branch` and `head_sha` so the orchestrator can publish later.
  - The reviewer and QA work on the local branch and diff. A PR is optional and they must not block just because none exists.
  - After QA the orchestrator runs a publish gate with four options: create a draft PR (recommended), create a ready PR, do not create a PR, or auto for the rest of this run (draft). It creates the PR with `gh pr create` using `.github/pull_request_template.md` and the coder's `pr_body`, then records `prNumber` and `prUrl` in run state. It marks the PR ready only when the user chose ready.
  - The default handoff reports the PR URL and stops; it does not wait for CI or AI reviews. `--watch-pr` opts into watching CI and Copilot review comments and sending focused fixes to the coder on the same branch, up to `--max-iterations` (default 2), never merging and never force pushing. The user can ask to resume the watch later; the orchestrator resumes from `.opencode/state/<slug>.json` without recreating the PR.
  - Flags: `--auto` skips stage gates but does not publish a PR or watch CI (it stops at the publish gate unless `--auto-pr`); `--auto-pr` publishes without asking, draft by default; `--ready-pr` publishes ready instead of draft; `--watch-pr` watches CI and AI reviews after publishing. The existing `--max-iterations`, `--gate-every` and `--budget-minutes` remain, and `--max-iterations` also bounds the watch fixes.
  - The orchestrator owns publication. Agents never merge and never force push.
- **Alternatives**:
  - Keep creating the PR from the coder as in D-31: fewer steps, but it removes the publish decision from the user and forces a handoff that may be premature.
  - Always wait for CI and reviews: safer but slow and costly; most changes only need a reviewable branch and a PR handed to the human.
  - Never open a PR from the pipeline: the branch is still useful, but the PR template, evidence and run summary would be lost.
- **Consequences**:
  - The PR becomes a handoff artifact created on demand; CI and reviews are human-owned by default and only watched with `--watch-pr` or an explicit request.
  - Run state stores the branch, base branch, PR number/URL, publish mode, watch flag and per-loop iterations.
  - Reviewer and QA prompts must not require a PR.
  - This refines D-32 and partially supersedes D-31: the pipeline no longer ends at a draft PR opened by the coder, it ends at a publish gate owned by the orchestrator. The rest of D-31 stands.
  - D-31 planned the board and Stitch decisions as D-33 and D-34; because D-33 is now this ADR, those become D-34 and D-35.
- **Notes from the PR-2 CodeRabbit review** (clarifications, not new decisions):
  - **Stacked PRs and squash merges**: when the parent merges, merge it into the child with a merge commit so the child keeps a reachable base. If the parent was squashed, merge `main` into the child before retargeting and merging; do not rebase a child that is already pushed.
  - **Retargeting does not trigger Copilot**: moving a PR's base to `main` does not by itself start Copilot review. After retargeting, push a commit or request Copilot review again.

## D-35: Stitch design intake and traceability

- **Status**: proposed
- **Date**: 2026-12-07
- **Context**: screens are designed in Google Stitch (responsive, HEROUI and `DESIGN.md` tokens). Exports lived outside the repository, so a spec could not point to the screen it implements, and a design change was not traceable. D-34 (board) stays separate; this ADR covers only design assets. D-34 and D-35 were reserved for this spec family (spec 003, PR-3).
- **Decision**:
  - Exported screens are committed to `docs/designs/<feature>/`, one folder per spec (`NNN-<slug>`). Each folder has a `README.md` that maps every screen to its `FR-*` / `BR-*` IDs and the Stitch project it came from.
  - Exports are optimised images or static HTML, not raw Stitch files. Keep each file small enough to review in a PR.
  - A spec lists its screens in its `Design` section (the spec template gets this section). A spec with no design says `not applicable`.
  - The `designer` agent (read-only, D-37) maps each screen to HEROUI components and tokens and returns a checklist; it does not edit product code.
  - Screens that cover no requirement are not implemented; they go back to the spec as a question.
- **Alternatives**:
  - Link to the Stitch project only: simple, but the link breaks when the project changes and a PR cannot show the design.
  - Generate code straight from Stitch exports: couples the app to the generator's output; rejected.
- **Consequences**:
  - Designs are versioned with the spec and visible in review.
  - Binary files grow the repository; keep exports optimised.
  - Responsive variants are kept in the same folder, not as separate specs.

## D-36: Per-agent models and switchable profiles

- **Status**: superseded by D-39
- **Context**: every agent inherited the global model, so hitting the quota of one free model (Big Pickle) stopped the whole pipeline. Roles differ in how much reasoning they need, and Copilot models differ a lot in price (`opencode models github-copilot --verbose` exposes the per-million-token cost). We want to use the free OpenCode models first and fall back to the cheapest Copilot model that fits each role when a limit is reached. D-34 and D-35 stay reserved for the board and Stitch intake (spec 003, PR-3).
- **Decision**:
  - Each agent declares `model:` in its frontmatter (`.opencode/agent/*.md`).
  - Two profiles, defined in one map in `scripts/switch-models.mjs`: `free` (OpenCode free models, default) and `copilot` (cheapest Copilot model per role).
  - `pnpm models:free`, `pnpm models:copilot` and `pnpm models:status` rewrite or show the `model:` lines. The script validates IDs against `opencode models` (skip with `--no-validate`). Restart opencode after switching.
  - Assignment (a hypothesis to review after the first features):

    | Agent        | `free`                                | `copilot` (input/output per 1M tokens)        |
    | ------------ | ------------------------------------- | --------------------------------------------- |
    | orchestrator | `github-copilot/claude-haiku-5.5`     | `github-copilot/claude-haiku-5.5` (0.1/0.5)   |
    | planner      | `opencode/nemotron-3.5-super-vl-free` | `github-copilot/gpt-6.1-terra` (1/5)          |
    | coder        | `opencode/deepseek-v4.1-flash-free`   | `github-copilot/mai-code-2` (1/5)             |
    | reviewer     | `opencode/flint-40b-free`             | `github-copilot/claude-haiku-5.5` (0.1/0.5)   |
    | qa           | `opencode/mimo-v2.6-flash-free`       | `github-copilot/gpt-6-luna` (0.1/0.5)         |
    | designer     | `opencode/hy4-flash-free`             | `github-copilot/gemini-3.8-flash` (0.75/3.75) |

  - Selection criteria: spend more where an error propagates (planner, reviewer), keep the reviewer in a different model family than the coder, and use the cheapest tier for mechanical roles (qa, designer, orchestrator).
  - Escalation rule when a cheap model fails: orchestrator to `gpt-6.1-terra`; coder to `claude-sonnet-5.5`; reviewer to `claude-sonnet-5.5`. Edit the map in the script; no third profile for now.
- **Alternatives**:
  - One global model: simplest, but one quota stops everything and cost cannot be tuned per role.
  - Always use paid models: more reliable, but unnecessary spend for mechanical roles.
  - A third `copilot-plus` profile: deferred until the cheap profile proves insufficient.
- **Consequences**:
  - A quota limit only affects the agents on that model; switching is one command.
  - Prices are reference values; Copilot may bill premium requests with multipliers, so the relative order is reliable but real cost may differ.
  - Free models can change or disappear; `models:status` and ID validation make breakage visible.
  - The free-model quality is unmeasured; review the assignment after the first runs (per-stage timings arrive with D-37).

## D-37: Pipeline efficiency: sized runs and read-only permissions

- **Status**: proposed
- **Context**: a docs-only change paid for the full pipeline (planner, coder, reviewer, QA, a gate per stage) and runs took 8 minutes for the coder and 5 for the reviewer, plus waits for CodeRabbit. Agents also paused on harmless read commands (`ls`, `grep`, `cat`).
- **Decision**:
  - Classify each run as `docs`, `small` or `feature` and run only the stages that size needs; show the classification in one gate and let the user raise it. When in doubt use the higher level. `docs` runs use an orchestrator checklist (IDs, ADR numbering and index, statuses, Prettier) instead of reviewer and QA.
  - The reviewer checks spec, `BR-*`, scope and ADRs; code quality is left to CI and Copilot review. Reviewer and QA run in parallel in `feature`. The same-commit rule from D-33 stays: any new coder commit is reviewed and tested again.
  - Default gates only after the plan (`feature`) and at the publish gate, plus on `request-changes` or a blocking question.
  - The orchestrator passes a short briefing to each subagent; the planner reuses an existing `tasks.md`.
  - All agents may run read-only commands without asking (`ls`, `cat`, `grep`, `rg`, `find`, read-only `git`/`gh`, `pnpm nx show`, `opencode models`). Safeguards ask again for redirections (`>`, `>>`), `.env`/`.pem`/`id_rsa` paths and `find -exec`/`-delete`; hard denies stay last. A test (`pnpm test:scripts`) keeps the block identical across agents.
  - Coder: `steps` 80 to 50 with a `partial` status, and only the affected checks.
  - Per-stage metrics (`startedAt`, `endedAt`, `model`, `iterations`) in the run state, with a timing summary at close.
- **Alternatives**:
  - Keep one pipeline for everything: simplest, but the cost per small change stays high.
  - Drop the internal reviewer: faster, but loses spec and business-rule checks that external reviewers cannot do.
  - Share the permission block through inheritance: opencode has none, so it is duplicated and tested.
- **Consequences**:
  - Misclassifying a change skips controls; the gate and the "higher level on doubt" rule mitigate it.
  - Parallel stages spend quota at the same time; per-agent models (D-36) spread it.
  - Permission patterns use last-match-wins; verify with a real run after restarting opencode.
  - Refines D-31 and D-33; supersedes none.

## D-38: Quota failures and per-agent model switch

- **Status**: proposed
- **Context**: a free model (Big Pickle) hit its quota and the session blocked for hours waiting for a retry, with no way to choose. `models:copilot` switched all six agents, spending paid quota on agents that were fine.
- **Decision**:
  - On a subagent quota or rate-limit failure the orchestrator does not wait or retry silently: it asks (retry now, step that agent up to `boost` or down to a cheaper model, or stop and save state) and records `agentFailures` in the run state. Since D-39 there is no free fallback, so the option to switch to a paid model is replaced by the `boost` and cheaper-model options.
  - The same rule applies to any subagent failure: `cancelled`, timeout, provider error or a reply without `## Result` (a `Task cancelled` with no text once went unnoticed). The run state is saved before each subagent.
  - Quality failures ask before boosting: the coder exhausts `--max-iterations` or `partial` steps, the reviewer requests changes twice on the same problem, or an agent declares the task beyond its capacity. The orchestrator never boosts an agent on its own; each boost is recorded in `boosts`, and an agent already boosted in a run is not offered boost again.
  - `pnpm models:boost <agent>` and `pnpm models:base <agent>` switch one agent (D-39); without an agent they switch all. A restart is needed and the run resumes from `.opencode/state/`.
  - The orchestrator runs on `github-copilot/claude-haiku-5.5` in both profiles, because it coordinates the whole session and cannot ask when its own model fails.
- **Alternatives**: automatic fallback to Copilot (spends paid quota without consent); keep Big Pickle for the orchestrator (a failure blocks the session).
- **Consequences**: a failure of the orchestrator's own model still needs a manual switch and restart. The `free` profile named in this text no longer exists (D-39).

## D-39: Copilot-only models with base and boost profiles

- **Status**: proposed
- **Date**: 2026-12-07
- **Context**: the free OpenCode models hit their usage limits and blocked the pipeline (D-36, D-38). The owner now has a GitHub Copilot Pro subscription on a personal account. Since 1 June 2026 Copilot bills by tokens in GitHub AI Credits (1 credit = 0.01 USD) and no longer by premium requests. Copilot Pro includes 1,500 credits a month (about 15 USD of tokens); extra usage is billed unless a budget stops it. Prices come from the GitHub "Models and pricing" page as of this date. Two prices are promotional: `gemini-3.8-flash` until 31 Dec 2026, and `mai-code-2`/`mai-code-2-flash` until 17 May 2027.
- **Decision**:
  - Every agent runs on GitHub Copilot. The `free` profile and the OpenCode free models are removed.
  - Two profiles in one map in `scripts/switch-models.mjs`: `base` (cheapest model that fits the role) and `boost` (one step up, for a quality failure or a hard task).
  - Assignment (input/output per 1M tokens):

    | Agent        | `base`                                        | `boost`                                       |
    | ------------ | --------------------------------------------- | --------------------------------------------- |
    | orchestrator | `github-copilot/claude-haiku-5.5` (0.10/0.50) | `github-copilot/gpt-6.1-terra` (1/5)          |
    | planner      | `github-copilot/gpt-6.1-terra` (1/5)          | `github-copilot/claude-sonnet-5.5` (2/10)     |
    | coder        | `github-copilot/mai-code-2` (0.50/2.50)       | `github-copilot/claude-sonnet-5.5` (2/10)     |
    | reviewer     | `github-copilot/claude-haiku-5.5` (0.10/0.50) | `github-copilot/claude-sonnet-5.5` (2/10)     |
    | qa           | `github-copilot/gpt-6-luna` (0.10/0.50)       | `github-copilot/claude-haiku-5.5` (0.10/0.50) |
    | designer     | `github-copilot/mai-code-2-flash` (0.05/0.25) | `github-copilot/mai-code-2` (0.50/2.50)       |

  - `pnpm models:base [agent]`, `pnpm models:boost [agent]` and `pnpm models:status` rewrite or show the `model:` lines. `models:status` labels a model with every profile it matches. Restart opencode after switching.
  - Budget: the owner sets a "Bundled AI credits" budget of 0 USD with "Stop usage when budget limit is reached" so usage never exceeds the included credits (owner task in GitHub billing, not in this repo).
  - Copilot automatic code review: not decided here. Each review costs about 0.25 USD (Lite) to 1.50 USD (Balanced) of credits; the reviewer agent covers the same ground for less. Pending owner decision on the `PRs` ruleset.
  - Selection criteria: stay on the cheapest model that fits; keep the reviewer in a different family from the coder in `base`.
- **Alternatives**:
  - Keep the free OpenCode models with Copilot as fallback: quota blocks stayed frequent and the fallback spent paid credits without a choice.
  - One model for everyone: simplest, but the mechanical roles pay for reasoning they do not need.
  - Copilot Pro+ (3,900 base credits): more headroom, but 39 USD a month; revisit if the Pro allowance runs out before the month ends.
- **Consequences**:
  - `boost` for coder and reviewer is the same family (Anthropic Sonnet), so the family separation only holds in `base`. Accepted; revisit if reviews stop catching coder mistakes.
  - Cost is per token, so long contexts (briefings, full diffs) cost more than the per-million price suggests; check the per-stage metrics (D-37) after the first runs.
  - Promotional prices end: `gemini-3.8-flash` is no longer used, and `mai-code-2` doubles on 17 May 2027.
  - A quota now means the monthly credits are spent; the quota rule in D-38 asks the owner whether to step up, step down or stop until the next month.
  - Prices are reference values taken from GitHub's page on the date above; the page is the source to check if they change.

## D-40: Budget counts active work, not wall-clock

- **Status**: proposed
- **Date**: 2026-12-08
- **Context**: `--budget-minutes` (D-31, D-37) counted wall-clock time since the run started. In the first real feature run (001-admin-auth) the 60-minute default was reported exhausted while most of that hour was waiting: human answers at gates, pauses between turns and a detour into Plan mode. The number did not reflect work or cost, so the forced gate fired for the wrong reason and lost credibility. Long runs with human gates are the normal case, not the exception.
- **Decision**:
  - `--budget-minutes` counts **active work only**: time when a subagent or the orchestrator is running a stage, a tool call or a fix loop.
  - The clock is **paused** while waiting for a user answer (`question`), at a gate, between turns and while the session is idle. Wall-clock elapsed time is still reported at close as a metric, but it does not trigger gates.
  - The run state records `budget.limitMinutes` and `budget.activeMs`, accumulated at the end of each stage and each fix loop. The forced gate fires when `activeMs >= limitMinutes * 60000`.
  - If a run predates this tracking, the orchestrator records what it can measure and marks the rest as unmeasured; it does not infer active time from wall-clock.
  - `--budget-minutes` keeps its default of 60; the change is what it measures, not the default.
- **Alternatives**:
  - Keep wall-clock: simplest, but it stops runs that barely worked and trains the user to ignore the gate.
  - Drop the budget entirely: loses the only guardrail against runaway loops; iteration limits alone do not bound a long single stage.
  - Count tokens or credits instead: closer to cost, but per-stage token data is not reliably available to the orchestrator today.
- **Consequences**:
  - A run can last hours of wall-clock with human gates and still be inside budget; the close report must show both numbers so the owner can see the difference.
  - The stage metrics from D-37 become the source of truth for active time; they must be recorded even when a stage fails or returns `partial`.
  - Refines D-31 and D-37; their budget wording is superseded by this ADR, the rest stands.

## D-41: Temporary migration skip when DIRECT_DATABASE_URL is missing

- **Status**: superseded by D-49 (closed 2026-12-14 after controlled production migration evidence; T06)
- **Date**: 2026-12-08
- **Context**: `Database migration` workflow (`.github/workflows/migrate.yml`) runs on `main` and fails when `DIRECT_DATABASE_URL` is not configured in the GitHub `production` environment. The database/infra for `kidplanner-prod` did not exist when this temporary workaround was chosen, so the secret could not be set then.
- **Decision**:
  - Temporarily skipped the migration step when `DIRECT_DATABASE_URL` was empty, emitting a GitHub Actions warning (option B, chosen 2026-12-08).
  - This was infra debt, not the target state. The skip was removed once the Neon prod database existed and `DIRECT_DATABASE_URL` was configured in the `production` environment (D-18, D-25, D-26).
  - Strict migration is now in place: `migrate.yml` runs `pnpm migrate:api` and fails when `DIRECT_DATABASE_URL` is empty.
- **Alternatives**:
  - Configure the secret immediately (A): correct, but blocked until infra exists.
  - Keep failing and document only (C): keeps the signal but leaves `main` red.
- **Consequences**:
  - The temporary skip made `main` less strict while production infrastructure was unavailable, but the target state is restored and a missing secret now blocks migration.
  - Closed on 2026-12-14 with owner-approved controlled production run 49246877884 (`Database migration`, conclusion `success`, head SHA `beeb51c`, dated 2026-12-14). Static verification of `.github/workflows/migrate.yml` confirms that the step fails when `DIRECT_DATABASE_URL` is empty and that the D-41 skip is removed. A live missing-secret run was intentionally not executed because `migrate.yml` runs only on `main` and would touch production; the owner accepted that residual risk.

## D-42: Credential boundaries for infrastructure PR plans

- **Status**: accepted
- **Date**: 2026-12-09
- **Context**: D-26 calls for infrastructure plans on PRs, but code from forks cannot safely receive production WIF credentials or provider secrets. T11 (spec 010) needs CI for infra without exposing credentials.
- **Decision**:
  - Fork PRs run only credential-free checks (`tofu fmt -check`, backend-disabled `validate`). They never receive WIF, Cloudflare, Neon or other secrets.
  - A credentialed `tofu plan` runs only for same-repository PRs to `main` whose `github.actor` is the owner (`goncedillo`), enforced by the literal `github.actor == 'goncedillo'` `if` comparison in `infra-plan.yml`. The `infra-plan` environment uses **No restriction** for deployment branches (PR refs are `refs/pull/N/merge`) and requires review by the same owner account, `goncedillo`, before releasing credentials to a separately scoped read-only plan identity.
  - Main `apply` uses a separate least-privilege apply identity. A plan job uploads the exact production plan as an artifact; an apply job behind manual approval of the `production` GitHub Environment downloads and applies only that plan (D-24, D-26).
  - Untrusted PR code never runs under `pull_request_target`.
- **Alternatives**:
  - Full plan on every PR with secrets (rejected: exposes credentials to untrusted code).
  - Another reviewed trust mechanism for every PR (not chosen; more process for a single maintainer).
- **Consequences**:
  - **Amended (2026-12-27)**: the credentialed PR plan runs only when `infra/**` changes; the same-repository and owner-actor guard remains unchanged.
  - Fork PRs get no provider-backed plan; the maintainer must run a trusted plan before apply.
  - **Amended by D-49**: the main apply runs in the single approved `release.yml` job after a fresh locked plan and fail-closed guards, rather than in a separate `infra-apply.yml` job. The credential boundaries and owner-reviewed PR plan remain unchanged.
  - Narrows the unconditional PR-plan wording of D-26 to the owner-actor, same-repository case. D-26 and D-42 remain accepted.
  - Owner acceptance of project-level IAM scope for the apply identity (single maintainer), recorded 2026-12-09: `roles/run.admin`, `roles/artifactregistry.admin` and `roles/iam.serviceAccountCreator` at project scope. Narrowing remains a later option; spec 010 `plan.md` cites this entry.
  - Updated by owner decision on 2026-12-10: the apply identity uses the project-level custom role `kidplanner_secret_container_admin` instead of `roles/secretmanager.secretAdmin`, with exactly `secretmanager.secrets.create`, `secretmanager.secrets.get`, `secretmanager.secrets.list`, `secretmanager.secrets.update`, `secretmanager.secrets.delete`, `secretmanager.secrets.getIamPolicy` and `secretmanager.secrets.setIamPolicy`. It explicitly excludes `secretmanager.versions.access`, so the identity cannot read secret values directly. Known residual risk, accepted by the owner on 2026-12-10 (option A): `secretmanager.secrets.setIamPolicy` lets the identity grant itself `roles/secretmanager.secretAccessor` on a secret and then read its value. This path also existed with the replaced `secretmanager.secretAdmin`. Mitigations: the identity runs only from `main` with `production` approval, and the plan is reviewed before each apply. The bootstrap state was not moved.
  - By owner decision on 2026-12-10, the obsolete `kidplanner-ci` service account was deleted and is not to be reused.
  - The apply identity receives `roles/iam.serviceAccountUser` only on the API runtime service account so it can set the Cloud Run service identity via `actAs`; this is not project-wide.

## D-43: Production domains and public URLs

- **Status**: accepted
- **Date**: 2026-12-14
- **Context**: the owner owns `kidplanner.app`. Production needs stable, branded HTTPS URLs rather than provider-generated hostnames, while retaining the free or near-free hosting design (D-08, D-21, D-22, D-23).
- **Decision**:
  - `kidplanner.app` is reserved for the future landing site. The web PWA is served at `https://my.kidplanner.app` through a Cloudflare Worker custom domain; the generated `workers.dev` URL remains only as a fallback and is not a configured auth origin.
  - The API is served publicly at `https://api.kidplanner.app` while remaining hosted on Cloud Run in `europe-southwest1`. Prefer a Cloud Run domain mapping when it supports that region; otherwise use a Cloudflare-proxied CNAME to the Cloud Run URL. The owner must verify the selected approach for `europe-southwest1` with a documented DNS, TLS and HTTPS health check before enabling production traffic.
  - Google OAuth authorized JavaScript origins are exactly `https://my.kidplanner.app` and `http://localhost:4200`. Production `frontend_origin` is `https://my.kidplanner.app`, `VITE_API_URL` is `https://api.kidplanner.app`, and `BETTER_AUTH_URL` is `https://api.kidplanner.app`.
  - Cloudflare owns DNS for the zone and supplies or terminates the required certificates. No certificate is managed by hand.
  - This decision supersedes D-21, D-22 and D-23 for public hostnames, TLS terminology and the previous `*.workers.dev` / `*.run.app` production URLs. Their accepted hosting choices remain useful history.
- **Alternatives**:
  - Keep provider-generated URLs: free and simpler, but inconsistent with the owned domain and the desired production identity.
  - Add a global external Application Load Balancer: likely around USD 18 per month and unnecessary before a verified regional domain mapping or Cloudflare-proxied CNAME is shown to fail.
  - Same-origin hosting rewrite: changes the CORS/auth boundary and adds routing complexity that the Bearer-token design does not require.
- **Consequences**:
  - The web and API continue to use different origins, so the Bearer-token flow and explicit production CORS/trusted origin remain required (D-09, D-10, D-23).
  - OAuth and Better Auth configuration must be updated together with DNS and deployment configuration; localhost remains available only for local development.
  - Owner actions are required to configure and verify the Cloudflare Worker custom domain, Google OAuth origins, `api.kidplanner.app` DNS and the regional Cloud Run custom-domain mechanism, plus TLS and `/health` checks.
  - If a direct Cloud Run mapping is unavailable, the Cloudflare proxy path must be tested for Host forwarding, TLS, WebSocket/header behavior needed by the API, and avoid a redirect loop.
  - The API custom-domain portion of this decision is superseded by D-46; the web domain and Google OAuth origins remain unchanged.

## D-44: Backup runner and transient dump storage

- **Status**: accepted
- **Date**: 2026-12-14
- **Context**: T10 needs a reproducible backup runner without self-hosted infrastructure. Backup dumps contain minors' data, must remain recoverable and EU-resident, and the project prioritizes free tiers (D-19, NFR-06, NFR-07, NFR-09).
- **Decision**:
  - The daily and monthly restore-test workflows run on GitHub-hosted runners (owner option A). No self-hosted backup runner is provisioned.
  - `pg_dump` connects to Neon's direct endpoint. The workflow encrypts the dump with `age` on the runner before any upload; only encrypted objects are uploaded to a private Cloudflare R2 bucket with EU jurisdiction and a 30-day lifecycle rule. No unencrypted dump is uploaded as an artifact, cache entry, object or log.
  - Temporary unencrypted files are removed immediately after encryption and are never intentionally retained. Workflow steps must avoid dump contents and secret values in logs, and the runner workspace is treated as ephemeral.
  - The cost constraint is explicit: use GitHub-hosted and provider free tiers first, with no self-hosted runner cost or persistent compute for backups.
- **Alternatives**:
  - Self-hosted runner: more control over transient storage, but adds maintenance, fixed cost and security responsibility.
  - Cloud Run Job plus Cloud Scheduler: portable in the future and avoids GitHub runner residency, but exceeds the initial zero-infrastructure-cost target.
  - Upload before encryption: simpler, but violates the end-to-end protection intended for backup contents.
- **Consequences**:
  - The dump exists transiently in unencrypted form on GitHub-hosted infrastructure between `pg_dump` completion and `age` encryption. This residual risk is accepted because only the encrypted form is uploaded or retained, GitHub-hosted runner workspace is ephemeral, and the project avoids persistent runner infrastructure.
  - Durable backup objects remain EU-resident in private R2; R2 is never given an unencrypted dump.
  - The monthly restore test must use GitHub-hosted infrastructure and the same encryption/decryption controls, with evidence that unencrypted artifacts are absent.
  - GitHub Actions inactivity and runner availability retain the caveats recorded in D-19; the owner must monitor scheduled workflows while preserving the free-tier-first constraint.

## D-45: API custom domain through a Cloudflare Worker proxy

- **Status**: rejected
- **Date**: 2026-12-17
- **Context**: D-43 selects `api.kidplanner.app` as the public API hostname while retaining Cloud Run in `europe-southwest1`; D-23 records the earlier `*.run.app`-only direction and its cost/complexity constraints. Cloud Run domain mapping is preview-only and unavailable for the selected Madrid region, while D-44 independently records the accepted backup-runner decision. A global external Application Load Balancer would add a recurring cost that the owner rejected.
- **Rationale**: The edge-proxy approach is rejected because the NFR-06 EU processing boundary raised in review, plus the extra cost and complexity of operating another public edge component, outweigh the benefit of an API custom domain. On 2026-12-20 the owner chose option C: retain the Cloud Run `run.app` URL and reinstate D-23 through D-46.
- **Decision**: implementing the custom-domain direction established by D-43 while leaving D-44 unchanged, deploy the `infra/edge/api-proxy` Cloudflare Worker at `api.kidplanner.app` on the Workers free tier and forward every allowed request to `https://kidplanner-api-rj6udkkfjq-no.a.run.app`. `UPSTREAM_ORIGIN` is a non-secret Wrangler variable. The Worker changes only the origin, removes hop-by-hop and client `Host` headers, adds forwarding metadata, preserves method/body and the upstream status/headers (including `Set-Cookie`), exposes no request bodies or headers in logs, and rejects paths outside `/api/` with 404 before fetch.
- **Alternatives**:
  - Cloud Run domain mapping: rejected because it is preview-only and unavailable in Madrid.
  - Global external Application Load Balancer plus serverless NEG: rejected because it has a recurring base cost.
  - Keep `*.run.app` only: simple, and selected in D-46 because it avoids the proxy boundary and operational overhead.
- **Consequences**:
  - The API does not gain `https://api.kidplanner.app`; D-46 defines the active Cloud Run URL.
  - Cloudflare remains the DNS/static-asset host only. The proposed Worker configuration and proxy logic are not deployed.
  - Custom-domain attachment and deployment are not owner/CI operational steps.
  - D-23 is reinstated by D-46; D-44 is unrelated and remains unchanged. D-45 is retained as the rejected implementation direction for history.

## D-46: API at Cloud Run run.app URL (reinstates D-23)

- **Status**: accepted
- **Date**: 2026-12-20
- **Context**: D-45's proxy is rejected. Cloud Run domain mapping is preview-only and is not available in `europe-southwest1`, while a global external Application Load Balancer adds a fixed monthly fee.
- **Decision**: reinstate D-23 and use `https://kidplanner-api-rj6udkkfjq-no.a.run.app` as the public API URL. Set `VITE_API_URL` and `BETTER_AUTH_URL` to that `run.app` URL; defer the API custom domain.
- **Alternatives**:
  - Cloudflare Worker proxy at `api.kidplanner.app`: rejected in D-45 because of the EU processing boundary, cost and complexity.
  - Cloud Run domain mapping: unavailable for the selected region.
  - Global external Application Load Balancer: adds a fixed monthly fee.
- **Consequences**:
  - The API remains directly on Cloud Run with no WAF beyond Google defaults.
  - Public invocation remains configured with `allUsers` as `run.invoker`, as in D-23; authentication and authorization continue to be enforced by the API.
  - CORS is limited to `https://my.kidplanner.app`. CORS is a browser boundary only, not a security boundary.
  - The API custom domain remains deferred. A global load balancer can be reconsidered in the future if the budget allows.

## D-47: Web custom domain managed by OpenTofu

- **Status**: accepted
- **Date**: 2026-12-20
- **Context**: D-43 makes `https://my.kidplanner.app` the web hostname served by the Cloudflare Worker `kidplanner-web`. The attachment of that custom domain was an untracked manual owner step in the Cloudflare dashboard. `apps/web/wrangler.jsonc` and `deploy-web.yml` do not create it, and `infra/` has no Cloudflare resource. The owner asked that this change be managed in infrastructure code.
- **Decision**: manage the web custom domain in `infra/envs/prod` with the pinned provider `cloudflare/cloudflare` 5.28.1 (D-27) and the resource `cloudflare_workers_custom_domain`, with `account_id`, `zone_id`, `hostname = "my.kidplanner.app"` and `service = "kidplanner-web"`. The Cloudflare `account_id` and `zone_id` are non-secret inputs supplied as Terraform variables from GitHub Environment variables. The API token remains the existing `CLOUDFLARE_API_TOKEN` secret (D-26). The `workers.dev` fallback is unchanged.
- **Alternatives**:
  - `routes` with `custom_domain: true` in `apps/web/wrangler.jsonc`: a small change, but the domain would be defined by the app deploy rather than infra, contrary to the owner's direction.
  - Keep it manual in the dashboard: not versioned and not reproducible.
- **Consequences**:
  - `infra-plan` and `infra-apply` also need the Cloudflare provider and the `account_id`/`zone_id` inputs. The secrets and workflow environment boundaries in D-42 and D-26 are unchanged.
  - The Worker script `kidplanner-web` must exist before the custom domain is attached. On a fresh account, perform a one-time manual web Worker bootstrap before the first `release.yml` run that applies the custom domain. After that bootstrap, normal releases retain the D-49 infra-before-web order.
  - Cloudflare provider v5 resource names are reviewed with `tofu plan`, as noted in the provider risk of D-27.
  - Named Wrangler environments are not used; `environment` is omitted because the Worker has no such environment (Cloudflare 10092) and the attribute is deprecated.
  - Cloudflare issues the certificate for the hostname; no certificate is handled by hand (D-43).
  - The API custom domain stays deferred (D-46).

## D-48: Google OAuth Client ID from a GitHub variable

- **Status**: accepted
- **Date**: 2026-12-26
- **Context**: the Google OAuth Client ID was maintained in two manual copies: the web bundle received the correct public value from a GitHub secret, while the API read a hand-created GCP Secret Manager version. The copies drifted and Better Auth rejected Google ID tokens because the configured audience did not match. The Client ID is public because it is shipped to every browser, unlike the Client Secret.
- **Decision**: store the Google OAuth Client ID as the GitHub Environment variable `GOOGLE_CLIENT_ID` in both `production` and `infra-plan`. Pass it to `infra/envs/prod` as `TF_VAR_google_client_id`; OpenTofu materializes each configured value as a new version of the GCP Secret Manager `GOOGLE_CLIENT_ID` secret. The web build reads the same environment variable as `VITE_GOOGLE_CLIENT_ID`. The Google Client Secret remains a secret and is unchanged. A Cloud Run template annotation contains only a SHA-256 digest of the Client ID so a value change creates a new API revision without exposing the raw ID in resource metadata.
- **Alternatives**:
  - Keep two manual copies: rejected because they can drift; this duplication already caused an invalid-ID-token failure.
  - Read Secret Manager during the web build: rejected because it would require additional Workload Identity Federation access for the web build and add a needless runtime dependency for public configuration.
- **Consequences**:
  - `GOOGLE_CLIENT_ID` has one change point for the web build and API runtime, in the GitHub Environment variables for `production` and `infra-plan`.
  - The value is stored in OpenTofu state. The state bucket remains private and versioned (D-24, NFR-06); this is acceptable only because a Google OAuth Client ID is public and already shipped in the web bundle.
  - The existing manually-created GCP secret version is superseded as infrastructure applies a Terraform-managed latest version. Old versions remain in Secret Manager history and may be disabled or retained according to operational policy.
  - Terraform's apply SA holds `roles/secretmanager.secretVersionManager` on `GOOGLE_CLIENT_ID` only (project-number condition). It cannot read secret values.
  - IAM conditions for Secret Manager use the project number (`projects/<NUMBER>/...`), not the project ID.
  - The Client Secret remains outside OpenTofu state and retains the existing secret handling.
  - Bootstrap IAM is applied manually; see `infra/README.md` operational notes.

## D-49: Single production release workflow

- **Status**: accepted
- **Date**: 2026-12-27
- **Context**: production releases ask the owner for up to six approvals per push to `main`. `migrate.yml`, `infra-apply.yml`, `deploy-api.yml` and `deploy-web.yml` have no `paths:` filters, so every push runs all of them. `deploy-api` waits on `workflow_run` from `migrate`; if migrations are skipped by a path filter, the API release is blocked (D-25, D-26, D-41, D-42, spec 011).
- **Decision**:
  - One workflow, `release.yml`, runs on push to `main` and on manual dispatch.
  - A `changes` job detects which components changed: API, web and infra. Each component has a clear path list.
  - One `release` job uses the `production` environment, so the owner approves once per release. Its steps run in order: migrations (always, before the API deploy, because they are idempotent and this keeps the schema ahead of the code even after a failed or superseded run), infra (only if infra changed), API deploy (only if API changed), and web deploy (only if web changed).
  - A manual dispatch (`workflow_dispatch`) runs the whole release (migrations, API, web and infra), with the same guards and the same `production` approval. It is the recovery path.
  - Ordering is inside one job, not through `workflow_run`. The exact-SHA migration evidence gate is no longer needed, because migration and deploy share the same run and SHA.
  - Infrastructure joins the release job. It plans on `main`, publishes the plan in the job summary, fails on `destroy` or unexpected IAM/secret changes, and applies that plan. The owner's reviewed PR plan (D-42) is the first review; the release approval is the second.
- **Alternatives**:
  - Keep separate workflows and add only `paths:` filters: smaller change, but still three to four approvals and a `workflow_run` ordering trap.
  - Infrastructure outside the release job: two approvals whenever infra changes, with no added protection, since the PR plan already reviews it.
- **Consequences**:
  - Fewer approvals and fewer redundant runs; the workflow reads top to bottom.
  - Amends D-42: the apply runs in the release job after the plan guards, not in a separate `infra-apply` workflow. The PR plan stays owner-only.
  - Residual risk: the `main` plan can differ from the reviewed PR plan if state changes in between; the plan guards and the summary reduce it.
  - A failing infrastructure plan or apply blocks the subsequent API and web deploys. This fail-closed order is intentional: later release components must not proceed after an infra failure.
  - The strict migration-order intent of D-18 remains in effect, while D-25's workflow boundary and D-41's migration-evidence mechanism are superseded by the single-job order.
  - D-25 and D-41 are superseded by D-49 and kept as history.

## D-50: Drop CodeRabbit review

- **Status**: accepted
- **Date**: 2026-12-27
- **Context**: the pay-per-review trial expired. CI, Copilot review and the internal reviewer agent already cover the repository's review needs, and CodeRabbit is not a required merge gate.
- **Decision**: stop using CodeRabbit in the repository workflow. Delete `.coderabbit.yaml`, remove active CodeRabbit requirements from agent prompts and documentation, and use CI, Copilot review and the internal `reviewer` agent as the review stack. D-32 is superseded by this decision and remains for history. The repository owner must uninstall the CodeRabbit GitHub App separately because removing repository configuration does not disable the installed app.
- **Alternatives**:
  - Continue CodeRabbit as a paid service: adds review coverage, but also recurring per-review cost and another review channel to operate.
  - Keep CodeRabbit configuration while disabling the app: configuration would continue to describe an inactive requirement and could become stale.
  - Replace it with another external bot: adds integration and review cost without a demonstrated gap in the existing stack.
- **Consequences**:
  - Review uses CI, advisory Copilot review and the internal reviewer agent; the human maintainer still owns merge approval.
  - Watch mode monitors CI and Copilot review only.
  - The CodeRabbit GitHub App remains installed until the owner removes its repository access in GitHub settings; this ADR changes repository configuration only.

## D-51: Atomic group creation and persistent group codes

- **Status**: accepted
- **Date**: 2026-12-27
- **Context**: FR-G02 requires listing the groups an admin belongs to, including joined ones (Q-04). FR-G03 requires a generated, read-only code. The creator becomes the owner (Q-05).
- **Decision**:
  - Create the group and its owner membership in one database transaction.
  - Generate the code on the server as a 32-bit random value (4 bytes in hex) from a secure random source; persist it for later display.
  - Enforce code uniqueness in the database, with bounded collision retries in the application.
  - List groups through memberships, never through the creator id alone.
- **Alternatives**:
  - Separate writes: risk of orphaned groups or memberships.
  - Application-only uniqueness check: races under concurrent creation.
  - Listing by creator: excludes joined groups (Q-04).
- **Consequences**:
  - Creation and listing stay consistent and support future joins.
  - The join slice must define its own abuse protection for codes.

## D-53: Temporary task assignment drafts before periods

- **Status**: superseded by D-55
- **Date**: 2026-12-31
- **Context**: FR-T03 and FR-T04 need task assignments per child before spec 008 implements periods. The domain model defines `TaskAssignment` inside a period. Treating a periodless record as a period assignment would hide that gap.
- **Decision**:
  - Until period support exists, persist one named planning draft per task and child, with a required count and group isolation.
  - Expose its status as `pending` without storing completion state.
  - Spec 008 migrates all surviving drafts to period-bound assignments, keeping task, child and count, and tests that migration before the draft table is retired.
- **Alternatives**:
  - A partial period lifecycle now: rejected, period lifecycle belongs to spec 008.
  - A nullable `periodId` on `TaskAssignment` indefinitely: rejected, it weakens the domain invariant and hides the migration obligation.
- **Consequences**:
  - Slice 1 delivers planning without pretending a period is active.
  - Spec 008 carries an explicit data-migration dependency.
  - Deleting a task in slice 1 removes its drafts, not historical period records.

## D-55: Task assignments without period until the period feature

- **Status**: proposed
- **Date**: 2027-01-01
- **Context**: D-53 introduced a separate planning draft and a migration obligation for spec 008. That anticipates a period model that does not exist yet. Tasks and per-child assignments can be described without any period.
- **Decision**:
  - A task assignment is one task, one child and a required count. It has no period.
  - Status is always `pending` until a feature that defines completion and periods exists.
  - The period field is added by the feature that introduces periods (spec 008), in its own migration and decision. Nothing in slice 1 depends on it.
  - The draft name is replaced by `task_assignment` (rename migration, no change to behaviour).
- **Alternatives**:
  - Keep D-53 and its migration obligation: rejected, it plans for a model no one has designed yet.
  - Add a nullable `periodId` now: rejected for the same reason.
- **Consequences**:
  - Simpler slice 1 model, with no stated data migration debt.
  - Spec 008 owns the decision of how existing period-less assignments get a period, when it exists.
  - D-53 is superseded; its history stays in this file.

## D-54: Routine permissions for the coder agent

- **Status**: proposed
- **Date**: 2027-01-02
- **Context**: the coder asked for confirmation on routine file and shell operations (`mkdir`, `cp`, `mv`, `python3`, `sed`), which stalled runs. Deletions of temporary files also prompted, which the owner does not want.
- **Decision**: the coder agent allows routine file and shell operations (`mkdir`, `cp`, `mv`, `cd`, `export`, `chmod +x`, `python3`, `sed`). Redirections to project files keep asking; only the session temp directory `/private/var/folders/*` is writable without prompt. Recursive deletion (`rm -rf`) is allowed only under `/private/var/folders/*`; any path containing `..` keeps asking.
- **Alternatives**:
  - Keep every routine command on `ask`: safe but stalls runs on trivial steps.
  - Allow `rm -rf *` broadly: rejected, too easy to delete project files.
- **Consequences**:
  - Coder runs need fewer confirmations; temp cleanup is silent.
  - Acceptance waits until the next feature shows the guards hold (handoff "Open decisions").
  - The allowlist lives in `.opencode/agent/coder.md`; changing it requires restarting opencode.
