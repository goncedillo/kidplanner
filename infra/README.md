# Infrastructure

This directory contains the OpenTofu configuration for durable production infrastructure. It follows D-24 and D-27.

## Layout

- `bootstrap/`: root for the GCP project APIs and remote-state bucket. It is applied rarely and manually.
- `modules/`: reusable modules, one concern per module.
- `envs/prod/`: production root with state isolated from bootstrap.

The OpenTofu scaffold intentionally creates no cloud resources. Web Worker deployment remains a release/owner operation. Bootstrap inputs and provider credentials are pending owner configuration.

## Operational notes

- Any IAM change in `infra/bootstrap` is applied manually by the owner before the next infrastructure apply, because the apply service account cannot change its own bootstrap IAM.
- Do not push directly to `main`; changes go through a PR so CI, the infrastructure plan job and reviews run.
- Apply plans can become stale if another run changes state between planning and approval. Relaunch with a fresh plan instead of re-running the apply job.

## State, secrets, and credentials

- Never commit state (`*.tfstate*`), secret variable files (`*.tfvars`), provider credentials, API keys, or private keys.
- Only non-secret examples ending in `*.tfvars.example` may be committed. The checked-in example contains variable names only.
- Never commit `.terraform/`; provider installations are reproducible from the committed `.terraform.lock.hcl` files.
- Production state uses a private, versioned GCS bucket (D-24). The public Google Client ID is stored in that state because OpenTofu manages its Secret Manager version; this is acceptable only because the Client ID ships in the browser bundle (D-48, NFR-06).
- Keep provider credentials in approved credential stores or short-lived local/CI authentication, not in configuration files.

## Per-root checks

Run these commands independently for each configured root (`bootstrap` and `envs/prod`):

```bash
tofu fmt -check

tofu init -backend=false
tofu validate
```

Formatting for the whole infrastructure tree can be checked from the repository root:

```bash
tofu fmt -check -recursive infra
```

`tofu init -backend=false` is for scaffold-only validation. Configured roots use their real backend.

## Bootstrap state migration (T03, D-24)

After the first successful `infra/bootstrap` apply, migrate local state to GCS:

```bash
cd infra/bootstrap
tofu init -migrate-state
tofu plan -var="billing_account=<BILLING_ACCOUNT_ID>"
```

The plan should show no changes. Do not commit `terraform.tfstate*` or the billing account ID. Keep the state bucket private, versioned, and EU-located (`kidplanner-infra-states`, `europe-southwest1`).

## CI authentication (T04, D-26)

`infra/bootstrap/wif.tf` creates a Workload Identity pool and GitHub OIDC provider restricted to `goncedillo/kidplanner` and the approved environments. It also creates three dedicated identities: `kidplanner-tf-plan` for read-only infrastructure planning, `kidplanner-tf-apply` for apply operations, including the custom role `kidplanner_secret_container_admin` without direct secret value access, and `kidplanner-api-deploy` for API image pushes and Cloud Run deployment. No JSON key is created. The obsolete `kidplanner-ci` identity was deleted by owner decision on 2026-12-10 (D-42) and is not to be reused.

After merging this D-48 follow-up, the owner must apply `infra/bootstrap` manually before the next infrastructure apply, using the same owner-credential procedure as T11.3. The bootstrap apply grants `kidplanner-tf-apply` `roles/secretmanager.secretVersionManager` only for `GOOGLE_CLIENT_ID`; the project IAM binding uses a Secret Manager resource condition with the GCP project number, not the project ID, and is limited to that secret and its version resources. The role supports the provider's complete version lifecycle without granting `secretmanager.versions.access`, so it cannot read secret values. This permission is required because the provider creates the version before the production apply can use a secret-level binding.

Credentialed PR plans are additionally limited to same-repository PRs targeting `main` whose `github.actor` is `goncedillo`. The `infra-plan` GitHub Environment must allow those PR refs and use the same `goncedillo` account as its required reviewer; the workflow keeps both the same-repository and owner-actor checks (D-42).

Store these values as GitHub Environment `production` variables (not secrets; they are identifiers):

- `GCP_WORKLOAD_IDENTITY_PROVIDER`: output `wif_provider`.
- `GCP_SERVICE_ACCOUNT`: output `ci_service_account`.

Store the public `GOOGLE_CLIENT_ID` as a GitHub Environment **variable**, not a secret, in both `production` and `infra-plan` (D-48). Both environments use the same value: infrastructure planning/apply receives it as `TF_VAR_google_client_id`, while the production web build receives it as `VITE_GOOGLE_CLIENT_ID`.

Read the GCP identifiers with `tofu -chdir=infra/bootstrap output`.

## Neon database (T05, D-07, D-18, D-28)

`infra/envs/prod/neon.tf` creates the Neon project `kidplanner-prod` (Postgres 17, `aws-eu-central-1`, 6-hour restore history for the Free plan) and the database `kidplanner`. Run with the Neon key and the org ID supplied at runtime:

```bash
set -a; source .env.local; set +a
export TF_VAR_neon_api_key="$NEON_API_KEY" TF_VAR_gcp_project_id=kidplanner-prod TF_VAR_gcp_region=europe-southwest1 TF_VAR_neon_org_id=<NEON_ORG_ID>
tofu -chdir=infra/envs/prod plan
```

Connection URIs contain passwords. They are not exposed as outputs yet; moving them to GCP Secret Manager is part of T09. The `envs/prod` state is in the private GCS bucket `kidplanner-infra-states` (prefix `envs/prod`).

## GCP runtime (T07, D-08, D-24, D-25)

`infra/envs/prod/runtime.tf` creates the Artifact Registry repository `kidplanner`, the Cloud Run service `kidplanner-api` (`europe-southwest1`, `min=0`, `max=3`), the runtime service account `kidplanner-api`, the Secret Manager containers, IAM for the dedicated `kidplanner-api-deploy` image/deploy identity, and the monthly budget (5 EUR, alert at 90%). OpenTofu also creates a `GOOGLE_CLIENT_ID` secret version from the public GitHub Environment variable (D-48); all other values remain outside OpenTofu state. The separate `kidplanner-tf-plan` and `kidplanner-tf-apply` identities manage read-only planning and infrastructure apply respectively; the apply identity uses `kidplanner_secret_container_admin` with no direct secret value access.

The image field and the client metadata are ignored after creation: CI deploys revisions (D-25). The service starts with a public Google placeholder image until the first CI release.

The budget and the Cloud Run service are configured with `user_project_override` and `billing_project` so API calls use the project quota.

Public invocation (`allUsers` as `run.invoker`) is granted on the API service only, because the SPA calls it from browsers. Authentication and authorization are enforced by the API (Better Auth, D-09, D-23).

## Web deploy (T08, D-21, D-23, D-25)

`apps/web/wrangler.jsonc` configures the Worker Static Assets deployment (`kidplanner-web`, SPA fallback). Wrangler is a pinned root dev dependency. CI or the maintainer deploys with:

```bash
set -a; source .env.local; set +a
export CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
pnpm nx build web
pnpm exec wrangler deploy --config apps/web/wrangler.jsonc
```

The Cloudflare API token must be scoped to the Workers/Pages deploy permission for this account. Do not commit the token. The generated `*.workers.dev` origin is recorded in the spec after the first real deploy.

### Web custom domain (D-47)

OpenTofu manages the `my.kidplanner.app` custom domain for the `kidplanner-web` Worker through `cloudflare_workers_custom_domain` in `infra/envs/prod`. The resource sets the `account_id`, `zone_id`, hostname and service, but omits `environment`: named Wrangler environments are not used, the Worker has no such environment, and the provider attribute is deprecated. Configure `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_ZONE_ID` as GitHub Environment variables (not secrets) in both `infra-plan` and `production`; the existing `CLOUDFLARE_API_TOKEN` remains a secret.

On a fresh account, perform a one-time manual bootstrap deploy of the `kidplanner-web` Worker before the first `release.yml` run that applies the custom domain. The normal release keeps its infra-before-web order, so this bootstrap is required only because the infrastructure resource cannot attach a custom domain to a Worker that does not exist yet. After the Worker exists, releases run normally. Cloudflare issues and manages the hostname certificate.

## Runtime secrets and config (T09, D-20, D-23, D-26, D-29, D-46)

Secret containers exist in GCP Secret Manager (`DATABASE_URL`, `DIRECT_DATABASE_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TEM_SECRET_KEY`, `TEM_SENDER_EMAIL`). OpenTofu manages only the public `GOOGLE_CLIENT_ID` version from the GitHub Environment variable (D-48); its previously hand-added version is superseded as the managed latest version. Do not add another manual copy. All other values remain outside infra state.

Load non-Client-ID values manually (example for one secret; repeat for each):

```bash
printf '%s' "$VALUE" | gcloud secrets versions add SECRET_NAME --data-file=- --project kidplanner-prod
```

Required values:

- `DATABASE_URL`: pooled Neon connection string (API runtime).
- `DIRECT_DATABASE_URL`: direct Neon connection string (migrations/ops).
- `BETTER_AUTH_SECRET`: random secret (do not reuse across environments).
- `GOOGLE_CLIENT_ID`: public Google OAuth Client ID supplied as the `GOOGLE_CLIENT_ID` GitHub Environment variable in `production` and `infra-plan`; OpenTofu manages the GCP secret version (D-48).
- `GOOGLE_CLIENT_SECRET`: Google OAuth Client Secret, supplied through the existing manual secret process and never stored in OpenTofu state.
- `TEM_SECRET_KEY` / `TEM_SENDER_EMAIL`: Scaleway TEM.

After all versions exist, enable wiring in Cloud Run and review the plan:

```bash
tofu -chdir=infra/envs/prod plan -var enable_runtime_secrets=true ...
```

Production defaults `frontend_origin` to `https://my.kidplanner.app`; local development keeps `http://localhost:4200` in the root `.env` (`FRONTEND_ORIGIN`). `BETTER_AUTH_URL` is currently the Cloud Run URL. CORS stays origin-locked in the API (D-23).
