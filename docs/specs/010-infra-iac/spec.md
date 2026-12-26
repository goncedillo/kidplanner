# Spec 010: Infrastructure as code (prod bootstrap)

- **Status**: in-progress
- **Date**: 2026-12-08
- **Owner**: Gonzalo Cedillo
- **Requirements**: NFR-06, NFR-07, NFR-09
- **ADRs**: D-07, D-08, D-12, D-18, D-19, D-20, D-21, D-22, D-23, D-24, D-25, D-26, D-27, D-28, D-29, D-41, D-43, D-45, D-46, D-47, D-48

## Problem and context

The application code and CI exist, but there is no provisioned infrastructure for `kidplanner-prod`. The database migration workflow fails until a real `DIRECT_DATABASE_URL` exists (temporary skip recorded in D-41), and the API/web cannot be deployed to a production environment. ADRs D-07/D-08/D-18-D-29 define the target (Neon + Cloud Run + Cloudflare Workers Static Assets + R2 backups, OpenTofu IaC, WIF CI auth), but there is no `infra/` scaffold and no created resources.

This spec covers the minimum production infrastructure needed to run KidPlanner safely and to unblock migrations. It is `prod` only; `dev` is deferred.

## Objective

Provision a reproducible `prod` environment (`kidplanner-prod`) so the database, API and web can be deployed with EU data residency, no long-lived GCP keys, and a documented path to close the D-41 migration debt.

## User stories

- As the maintainer, I want a prod Postgres database provisioned as code/manual bootstrap, so that migrations can run against a real database.
- As the maintainer, I want the API deployed as a container to Cloud Run in Madrid, so that the SPA can use a stable `*.run.app` endpoint (D-08, D-23).
- As the maintainer, I want the web deployed as static assets on Cloudflare Workers, so that the PWA is served over HTTPS without a custom domain (D-21).
- As the maintainer, I want CI to authenticate with WIF and scoped tokens, so that no long-lived GCP JSON key exists (D-26).
- As the maintainer, I want backups and secrets handled per ADRs, so that minors' data stays in the EU and is recoverable (NFR-06, NFR-07, NFR-09).

## Scope

### In scope

- OpenTofu scaffold under `infra/` (`bootstrap/`, `modules/`, `envs/prod/`) with remote state in a private versioned GCS bucket (D-24, D-27).
- GCP project `kidplanner-prod`: required APIs, GCS state bucket (bootstrap), Artifact Registry, Cloud Run service, Secret Manager, IAM, budget alerts, WIF for GitHub Actions (D-08, D-24, D-25, D-26).
- Neon `prod` project/database/branch in `aws-eu-central-1` (Frankfurt), Postgres 17, pooled and direct connection strings (D-07, D-18, D-28).
- Cloudflare Worker Static Assets for the web on `*.workers.dev` (no custom domain yet) (D-21, D-23).
- CI wiring for infra plan/apply and app deploys, respecting the infra-vs-release boundary (D-25).
- Secret placement model (personal secret manager, GitHub Environment `production`, GCP Secret Manager) and closing D-41.
- R2 backup bucket EU + lifecycle as the backup slice (D-12, D-19), coordinated with spec 002.

### Out of scope

- A `dev` environment (later).
- Custom domains for the web and DNS-zone migration (D-43). T11.8 is cancelled by D-46; the API uses its Cloud Run `run.app` URL instead of an edge-proxy custom domain.
- Cloud Run custom domain mapping is deferred by D-46; the API remains at `https://kidplanner-api-rj6udkkfjq-no.a.run.app`.
- Application feature work (groups/children/tasks/etc.).
- Marketing/analytics infrastructure.

## Acceptance criteria

Use `Given / When / Then` scenarios. Each scenario references the requirement or rule it validates.

### Scenario 1: State and IaC scaffold

- **Given** the `infra/` scaffold and bootstrap credentials
- **When** the maintainer runs `tofu init` and `tofu plan` for bootstrap/prod
- **Then** state is stored in a private versioned GCS bucket and no secrets are committed (D-24, D-27)

### Scenario 2: Neon database exists

- **Given** the Neon prod project configuration
- **When** the slice is applied/created
- **Then** a Postgres 17 database exists in `aws-eu-central-1` and yields pooled `DATABASE_URL` and direct `DIRECT_DATABASE_URL` (D-07, D-18, NFR-06)

### Scenario 3: Migration debt closed

- **Given** `DIRECT_DATABASE_URL` stored in GitHub Environment `production`
- **When** the migration workflow runs on `main`
- **Then** it runs `pnpm migrate:api` strictly (no skip) and fails if the secret is missing (D-18, D-25, D-41)

### Scenario 4: API runs on Cloud Run

- **Given** a built container image in Artifact Registry
- **When** CI deploys a new revision
- **Then** the API is reachable on `*.run.app` in `europe-southwest1` with `max-instances` guardrail and config from env/secrets (D-08, D-20, D-23, D-25)

### Scenario 5: Web runs on Cloudflare Workers

- **Given** a web build
- **When** CI deploys static assets
- **Then** the PWA is served from `*.workers.dev` as an SPA and calls the API via configured `VITE_API_URL` (D-21, D-23)

### Scenario 6: CI auth without long-lived GCP keys

- **Given** GitHub Actions workflows
- **When** they access GCP
- **Then** they use Workload Identity Federation/OIDC; no service account JSON key exists (D-26)

### Scenario 7: Backups are EU and recoverable

- **Given** the R2 backup bucket and workflow
- **When** a backup runs
- **Then** the encrypted dump is stored in EU-jurisdiction private R2 with 30-day lifecycle and a restore path exists (D-12, D-19, NFR-06, NFR-07, NFR-09)

## Design

- Screens: not applicable: infrastructure and deployment only.

## Bootstrap inputs (T01)

Non-secret inputs confirmed by the owner (2026-12-08):

- GCP project: `kidplanner-prod` (existing project).
- GCP billing account: confirmed by owner (stored outside the repo).
- GCS state bucket: `kidplanner-infra-states`, location `europe-southwest1` (EU, private, versioned; D-24, NFR-06).
- GitHub repo/environment: `goncedillo/kidplanner`, environment `production`.
- Budget: 5 EUR/month, alert at 90%.
- Cloud Run: `europe-southwest1`, `min-instances=0`, `max-instances=3` initial guardrail (low initial usage).
- Neon: `aws-eu-central-1` (Frankfurt), Postgres 17, project/db/branch to be created by infra (provider gate D-28). API key stored outside the repo.
- Cloudflare: account exists, no resources yet; Worker Static Assets `*.workers.dev`, scoped API token stored outside the repo.
- OpenTofu: local version 1.13.11; `required_version` aligned to 1.13.11 (D-27 pinned 1.13.9; patch-level alignment, no behavior change).

Generated origins (`*.run.app`, `*.workers.dev`) will be recorded when the services exist.

## Documentation impact

- `requirements.md`: no ID changes (NFR-06/NFR-07/NFR-09 already cover this).
- `domain-model.md`: no change.
- `decisions.md`: D-41 closed by a follow-up change when migrations are strict; D-48 records the GitHub-variable source of truth for the public Google OAuth Client ID and Terraform-managed Secret Manager version. OpenTofu patch pin alignment is recorded in this spec; escalate to ADR only if tool version policy changes.
