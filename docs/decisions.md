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

| ID                                                         | Title                                        | Status   |
| ---------------------------------------------------------- | -------------------------------------------- | -------- |
| [D-01](#d-01-monorepo-with-nx-and-pnpm)                    | Monorepo with Nx and pnpm                    | accepted |
| [D-02](#d-02-frontend-stack)                               | Frontend stack                               | accepted |
| [D-03](#d-03-backend-stack-and-persistence-boundary)       | Backend stack and persistence boundary       | accepted |
| [D-04](#d-04-ui-language)                                  | UI language                                  | accepted |
| [D-05](#d-05-testing-strategy)                             | Testing strategy                             | accepted |
| [D-06](#d-06-ci-with-github-actions-and-nx-affected)       | CI with GitHub Actions and `nx affected`     | accepted |
| [D-07](#d-07-database)                                     | Database                                     | accepted |
| [D-08](#d-08-hosting-for-api)                              | Hosting for the API                          | accepted |
| [D-09](#d-09-admin-authentication)                         | Admin authentication                         | proposed |
| [D-10](#d-10-child-authentication)                         | Child authentication                         | proposed |
| [D-11](#d-11-notifications)                                | Notifications                                | accepted |
| [D-12](#d-12-image-and-file-storage)                       | Image and file storage                       | proposed |
| [D-13](#d-13-linting)                                      | Linting                                      | proposed |
| [D-14](#d-14-typescript-module-resolution)                 | TypeScript module resolution                 | accepted |
| [D-15](#d-15-jest-config-format)                           | Jest config format                           | accepted |
| [D-16](#d-16-e2e-browser-projects)                         | E2E browser projects                         | accepted |
| [D-17](#d-17-pwa-icons)                                    | PWA icons                                    | proposed |
| [D-18](#d-18-data-access-without-orm)                      | Data access without ORM                      | proposed |
| [D-19](#d-19-database-backups)                             | Database backups                             | proposed |
| [D-20](#d-20-portability-rules)                            | Portability rules                            | accepted |
| [D-21](#d-21-frontend-hosting)                             | Frontend hosting                             | accepted |
| [D-22](#d-22-dns-and-tls)                                  | DNS and TLS                                  | accepted |
| [D-23](#d-23-api-url-without-custom-domain)                | API URL without custom domain                | accepted |
| [D-24](#d-24-infrastructure-as-code)                       | Infrastructure as code                       | accepted |
| [D-25](#d-25-boundary-between-infrastructure-and-releases) | Boundary between infrastructure and releases | accepted |
| [D-26](#d-26-ci-authentication-without-long-lived-keys)    | CI authentication without long-lived keys    | accepted |
| [D-27](#d-27-opentofu-instead-of-terraform)                | OpenTofu instead of Terraform                | accepted |
| [D-28](#d-28-neon-terraform-provider)                      | Neon Terraform provider                      | accepted |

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

- **Status**: proposed
- **Context**: admins sign in with Google or email (FR-G01).
- **Options**: managed provider (Auth0, Clerk, Supabase Auth) or custom auth with Passport.
- **Open impact**: group roles are settled by Q-04 and Q-05 (owner and member, FR-G04 to FR-G06).

## D-10: Child authentication

- **Status**: proposed
- **Context**: children sign in with a code generated by the admin (FR-K01).
- **Decision (partial)**: the login code is the only credential. It must be long and random, and sign-in must limit failed attempts (NFR-05). Codes are permanent and rotatable by the admin, with no expiry (Q-06, BR-06).
- **Open impact**: token design after sign-in (session lifetime, storage on the device) and the code format and length.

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

- **Status**: proposed
- **Decision**: not needed for now.

## D-13: Linting

- **Status**: proposed
- **Context**: ESLint is not configured yet, so CI does not run lint.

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

- **Status**: proposed
- **Context**: D-03 forbids an ORM. The repository layer still needs typed queries and versioned migrations.
- **Options**:
  - Kysely: typed SQL query builder, no runtime ORM.
  - Raw SQL with `pg` and a thin repository per aggregate.
- **Open impact**: migration tool (for example `node-pg-migrate`), connection pooling settings per Cloud Run instance (see D-07).

## D-19: Database backups

- **Status**: proposed
- **Context**: Neon Free keeps only 6 hours of restore history. Minors' data must be recoverable.
- **Leaning**: scheduled `pg_dump` from a GitHub Actions job to a private storage bucket, with retention defined in the same change. Also tested by restoring into a scratch database.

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

- **Status**: accepted
- **Decision**: the PWA is deployed as static assets on Cloudflare Workers (Workers Static Assets) with `not_found_handling = "single-page-application"`.
- **Alternatives**:
  - Cloudflare Pages: same free tier and Git integration; Cloudflare documents Workers as the primary platform for new projects.
  - Firebase Hosting: 10 GB of transfer per month in the free tier; the site is disabled after that.
  - Vercel or Netlify: viable, but adds a platform we do not otherwise need.
- **Consequences**: requests for static files are free and unlimited. Only requests that run Worker code count toward the Workers free quota. No Worker code is needed for the SPA.

## D-22: DNS and TLS

- **Status**: accepted
- **Decision**: the domain's DNS zone is managed in Cloudflare. TLS certificates are issued and renewed automatically: Cloudflare for the frontend hostname, Google for `*.run.app`.
- **Consequences**: no certificates are managed by hand. Registration of the domain is an annual cost only.

## D-23: API URL without custom domain

- **Status**: accepted
- **Decision**: the web app calls the API at the Cloud Run `*.run.app` URL, configured at build time. CORS allows only the frontend origin. Authentication uses an `Authorization` header, not cross-site cookies.
- **Alternatives** (only if a custom API domain is needed later):
  - Global external Application Load Balancer with a serverless NEG (roughly 18 USD per month base cost).
  - Firebase Hosting rewrite of `/api/**` to Cloud Run (same origin, but 10 GB transfer limit and Firebase terms).
  - Cloud Run domain mapping: rejected; preview only and not available in Madrid.
- **Consequences**: no load balancer in the first version. Cloudflare proxying in front of `run.app` is not possible without one of the alternatives above.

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

- **Status**: accepted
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
  - CI runs `plan` on pull requests and `apply` on `main` behind a manual approval gate.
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
