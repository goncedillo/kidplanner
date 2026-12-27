# Plan 010: Infrastructure as code (prod bootstrap)

> Historical note: references below to the former production workflows are superseded by the single `release.yml` workflow in D-49.

- **Spec**: [spec.md](./spec.md)
- **Status**: draft
- **ADRs**: D-07, D-08, D-12, D-18, D-19, D-20, D-21, D-22, D-23, D-24, D-25, D-26, D-27, D-28, D-29, D-41, D-43, D-44, D-45, D-46, D-47, D-48

## Technical approach

Implement infrastructure in small, independently verifiable slices under `infra/` with OpenTofu (D-27). Keep a single owner per concern (D-25): IaC owns durable infrastructure; CI owns container image and static-asset releases. Do not commit credentials, secret tfvars or state. Avoid putting secret values into state; protect the remote state bucket and access to it.

Run the D-28 provider gate (`kislerdm/neon` with `init`/`plan`) before creating resources. D-27 prescribes a Terraform fallback and D-28 permits manual Neon creation: stop and obtain a reconciled decision if the gate fails. Do not silently select a fallback or change an accepted ADR.

Each slice ends with its applicable checks green. Distinguish offline scaffold checks from credentialed plans, applies and production smoke tests; record unavailable checks and their prerequisites rather than claiming they passed.

`prod` only. The owned domain is `kidplanner.app`: the web is `https://my.kidplanner.app`, the API is `https://kidplanner-api-rj6udkkfjq-no.a.run.app`, and `kidplanner.app` is reserved for the future landing site (D-43, D-46). The Worker-generated `workers.dev` URL remains only as fallback. The Cloud Run `run.app` URL is the public API URL; the API custom domain is deferred (D-21, D-23, D-46). Resource name prefix: `kidplanner-prod`.

## Affected projects

- `apps/api`: Docker/runtime env contract only if needed; no provider SDKs.
- `apps/web`: build-time `VITE_API_URL` / CORS origin alignment.
- `libs/`: none expected.
- `infra/`: new scaffold (bootstrap + modules + envs/prod); the proposed `edge/api-proxy` Worker is cancelled by D-46.
- `.github/workflows/`: migrate strictness (D-41 close), deploy workflows, infra plan/apply.

## Domain model changes

None.

## API changes

None (deployment/config only). Production CORS/trusted origins must include `https://my.kidplanner.app`; localhost development uses `http://localhost:4200`. `BETTER_AUTH_URL` is `https://kidplanner-api-rj6udkkfjq-no.a.run.app` (D-43, D-46).

## Data and migrations

- Neon Postgres 17 in Frankfurt (`aws-eu-central-1`) (D-07).
- `DATABASE_URL` pooled for API; `DIRECT_DATABASE_URL` direct for migrations/backups (D-18).
- Migrations continue via `kysely-ctl` in CI before deploy (D-25). The D-41 skip was removed once the secret existed; strict migration is verified (D-41/T06).

## Frontend changes

No UI feature changes. Build/deploy config: API base URL, allowed origin, and the public `VITE_GOOGLE_CLIENT_ID` sourced from the GitHub Environment variable `GOOGLE_CLIENT_ID`. The same variable is passed to OpenTofu as `TF_VAR_google_client_id` and materialized as the GCP Secret Manager `GOOGLE_CLIENT_ID` version used by the API (D-48).

## Slice plan

1. **Bootstrap (manual, owner):** GCP project `kidplanner-prod`, billing, APIs, versioned private GCS state bucket (EU), local `tofu` apply. Credentials in personal secret manager.
2. **Neon DB:** created prod DB (provider gate D-28). Capture pooled/direct URLs. Store `DIRECT_DATABASE_URL` in GitHub Environment `production` (+ later Secret Manager). The D-41 skip was removed and strict migration was verified in T06.
3. **GCP runtime:** Artifact Registry, Cloud Run (`europe-southwest1`, `min=0`, `max-instances` guardrail), Secret Manager, IAM, budgets, WIF for GitHub Actions.
4. **Cloudflare web:** Worker Static Assets, SPA fallback, custom domain `my.kidplanner.app`, CI deploy with Wrangler, and a scoped API token. `workers.dev` is fallback only (D-21, D-43).
5. **Backups (spec 002):** private R2 EU bucket + lifecycle 30d, direct-endpoint dumps and `age` encryption on a GitHub-hosted runner, backup/restore workflows and WIF/SM integration (D-44).
6. **API public URL (T11.8/D-46):** the API custom-domain edge proxy is cancelled. The Cloud Run `https://kidplanner-api-rj6udkkfjq-no.a.run.app` URL remains the public API endpoint, and the custom domain is deferred (D-23, D-45, D-46).

## Runtime secrets enablement (owner-approved)

The owner approved option A: enable all seven runtime secrets in GCP Secret Manager through a reviewed PR. Each required secret now has an `ENABLED` version, so `enable_runtime_secrets` defaults to `true` and Cloud Run references only `latest` secret versions (D-20, D-26). No secret values are committed or written by OpenTofu.

Owner evidence required: on a recorded date, run `gcloud secrets versions list` for each of the seven names and retain evidence that an `ENABLED` version exists without exposing secret values.

For production, `frontend_origin` becomes `https://my.kidplanner.app`; `http://localhost:4200` remains the local-development origin. Set `VITE_API_URL` and `BETTER_AUTH_URL` to `https://kidplanner-api-rj6udkkfjq-no.a.run.app`. `api_max_instances` remains at the approved guardrail of 3.

Owner rollout steps:

1. Review the credentialed `infra-plan` output for the PR and confirm it enables only the intended secret references; do not run a plan with credentials from an offline coding session.
2. `DIRECT_DATABASE_URL` is configured in the GitHub Environment `production`, and T06/D-41 are closed with controlled migration evidence. Merge reviewed changes into `main`; this triggers `migrate.yml`, which uses the `production` environment and waits for production approval if required reviewers are configured, and `infra-apply.yml`. The database was empty per the owner when the controlled T06 migration was recorded; verify subsequent migration results in the migration log.
3. Approve the production environment for the `infra-apply.yml` plan job and again for the apply job, which applies only the `prod.tfplan` artifact produced by the plan job.
4. Apply the web custom domain for `my.kidplanner.app` through `infra/envs/prod` (`cloudflare_workers_custom_domain`, D-47) after the `kidplanner-web` Worker exists (run `deploy-web.yml` first on a fresh account), and verify that `workers.dev` remains only fallback.
5. Add Google OAuth authorized JavaScript origins `https://my.kidplanner.app` and `http://localhost:4200`.
6. Set production `frontend_origin`, `VITE_API_URL` and `BETTER_AUTH_URL` as specified in D-46, then verify CORS, OAuth and `GET https://kidplanner-api-rj6udkkfjq-no.a.run.app/api/health`.

## T11: CI and deployment automation

T11 changes GitHub Actions only. It does not apply infrastructure, run migrations, or configure custom domains (D-24, D-25). D-43 records the web hostname owner steps, and D-46 selects the direct Cloud Run API URL. Runtime secrets are enabled separately through the owner-approved reviewed-PR path above.

- **Infrastructure:** pin OpenTofu 1.13.11, use the committed lockfile, never `init -upgrade` in CI (D-27, D-28). Forks get only credential-free format and backend-disabled validation in `infra-pr.yml` (D-42). Credentialed PR plans are limited by workflow `if` to same-repository PRs where `github.actor == 'goncedillo'`, the explicit single-owner check. The protected `infra-plan` environment has no deployment-branch restriction and relies on the owner required reviewer; its read-only plan identity receives no credentials before that gate. Main apply is split into plan and apply jobs that both use the `production` environment so their OIDC tokens satisfy the existing `environment == production` WIF condition on `main`. This intentionally requires production approval for the plan job and again for the apply job; a separate plan path was not added to avoid widening WIF trust. The apply job downloads and applies only the exact plan artifact uploaded by the plan job. The bootstrap identities must still be applied manually by the owner before cloud workflows can run.
  - Historical note: D-42 was amended to run credentialed PR plans only for `infra/**` changes; the original description above reflects the workflow's trust guard at the time.
- **Web:** on `main` and approved `workflow_dispatch`, Nx builds with `VITE_API_URL=https://kidplanner-api-rj6udkkfjq-no.a.run.app` and `VITE_GOOGLE_CLIENT_ID` sourced from the production `GOOGLE_CLIENT_ID` secret, then Wrangler deploys with Cloudflare secrets scoped to the deploy step from `production` (D-20, D-21, D-23, D-25, D-43, D-46). The public Worker custom domain is `my.kidplanner.app`; `workers.dev` remains fallback only. The redundant root `deploy:web` script is removed because Wrangler is not a dev dependency and the documented deployment path already uses CI.
- **API:** the deployment job is enabled with the exact-SHA migration evidence gate. The early gate runs before the `production` approval, and the deploy job requires a successful verification result on `main` and repeats the same evidence, latest-attempt and SHA checks after approval so stale or changed state blocks the release. It then builds `apps/api/Dockerfile` with the repository root as context, pushes the commit-SHA tag to the `kidplanner` Artifact Registry in `europe-southwest1`, resolves the pushed digest, and deploys that immutable digest to the existing Cloud Run `kidplanner-api` service with `gcloud run deploy` (D-08, D-25, D-26). The digest is passed to the deploy command through an environment variable. It uses WIF through the `GCP_WORKLOAD_IDENTITY_PROVIDER` and `GCP_SERVICE_ACCOUNT` variables; the latter must identify the dedicated `kidplanner-api-deploy` service account. The obsolete `kidplanner-ci` identity is not reused. The job changes neither runtime environment variables nor secrets: those remain Terraform-owned. `infra/envs/prod/runtime.tf` intentionally ignores `template[0].containers[0].image` after creation, so `gcloud run deploy` is the release owner for the Cloud Run image, while IaC owns the service and runtime configuration. The final smoke step retries `GET /api/health` five times, ten seconds apart, and requires HTTP 200. A failed smoke leaves the new revision live; the owner must manually roll it back. The owner must approve the `production` environment for the deploy job before it authenticates or releases the image. Manual migration evidence must be the successful latest attempt for that exact run and SHA. The first production release will occur on the next `main` push that passes the migration gate and is approved in `production`.
- **Ordering:** `migrate.yml` uses the single `migrate-main` concurrency group with cancellation disabled (D-18), serializing migrations across `main` commits. GitHub concurrency keeps at most one pending run and replaces an older pending run with a newer one; the running migration is not cancelled. The API release gate still requires migration evidence for the exact release SHA, so a superseded pending migration cannot authorize that commit. Web and API releases use separate concurrency groups with cancellation disabled, so a pending web approval cannot block the API release; both still require production approval. Failed, cancelled, skipped, missing or stale evidence blocks deploy. T11 wires this but does not execute a migration.
- **Environment guard:** the GitHub Environment `production` deployment-branch custom policy must be restricted to `main`. This is a manual repository setting, required alongside workflow job guards so `workflow_dispatch` from another branch cannot reach production secrets; the owner must verify it before production use (D-25, D-26, NFR-07). The `infra-plan` environment deployment branches must be set to **No restriction**, because pull request runs use `refs/pull/N/merge` and GitHub environment branch policies cannot filter by PR source repository. Set the GitHub Environment required reviewers to the same owner account, `goncedillo`; same-repository and owner-actor trust are enforced only in the workflow `if`, not by an environment branch rule.
- **Trust:** verify workflow identity, event, branch, conclusion, latest attempt and SHA before checkout or deploy; serialize production releases and recheck freshness after approval. Third-party actions in workflows that can receive production secrets are pinned to full commit SHAs with version comments. Mutable action tags elsewhere remain an accepted risk outside T11 scope and must be migrated to full SHAs when those workflows are next changed.
- **Verification:** validate workflow syntax and conditions offline; test fork, trusted PR, approval, migration success/failure/skipped, missing and stale-SHA paths. Cloud checks stay pending until credentials and T06 evidence exist.

### T11.8: API custom domain via edge proxy (cancelled)

Cancelled by D-46 on 2026-12-20. The API remains deployed to Cloud Run in Madrid and uses `https://kidplanner-api-rj6udkkfjq-no.a.run.app` directly. D-45 is rejected; no Cloudflare API proxy, custom-domain attachment or proxy deployment steps remain. After release, smoke-test `https://kidplanner-api-rj6udkkfjq-no.a.run.app/api/health` and keep the API consumer/CORS configuration aligned with D-46.

## T11 identity decisions (2026-12-09)

- Repository: `goncedillo/kidplanner`. WIF accepts only `refs/heads/main` with environment `production` (apply and deploy); same-repository, base-`main` PRs use a separate plan environment only when the workflow's explicit `github.actor == 'goncedillo'` owner check passes; forks get no credentials (D-42).
- The plan identity keeps `roles/viewer` and `roles/storage.objectViewer` on the state bucket. It receives `NEON_API_KEY` and `CLOUDFLARE_API_TOKEN` only inside the protected plan environment after the same-repository/owner actor checks. The `NEON_API_KEY` environment secret must exist in both `infra-plan` and `production`; each OpenTofu plan/apply step maps it twice, as provider credential `NEON_API_KEY` and required root input `TF_VAR_neon_api_key`.
- The apply identity uses the project-level custom role `kidplanner_secret_container_admin` instead of `roles/secretmanager.secretAdmin` because the prod root creates the seven runtime secret containers before secret-level IAM can authorize their creation. Its exact permissions are `secretmanager.secrets.create`, `secretmanager.secrets.get`, `secretmanager.secrets.list`, `secretmanager.secrets.update`, `secretmanager.secrets.delete`, `secretmanager.secrets.getIamPolicy` and `secretmanager.secrets.setIamPolicy`. It intentionally excludes `secretmanager.versions.access`, so the apply identity cannot read secret values directly (D-42; owner acceptance updated 2026-12-10). Residual risk accepted by the owner (option A): `setIamPolicy` allows self-granting `secretAccessor` and then reading a value; mitigated by `main`-only execution with `production` approval and reviewed plans. No state was moved and the existing runtime secret IAM is unchanged. `roles/iam.serviceAccountCreator` is project-scoped because the prod root creates `kidplanner-api`; `roles/iam.serviceAccountAdmin` and `roles/iam.serviceAccountUser` are scoped to the runtime service account, with the latter allowing apply to set the Cloud Run identity via `actAs`. `roles/run.admin` and `roles/artifactregistry.admin` remain project-scoped, accepted by the owner and recorded in D-42 (2026-12-09), to be narrowed later if needed because the configured resources include project APIs, service/repository creation and IAM bindings. Credentialed validation of the custom permission names and effective role contents remains pending in a reviewed plan.
- API deployment uses a dedicated service account, separate from plan and apply identities. `kidplanner-ci` is the old identity, was deleted by owner decision on 2026-12-10, and must not be reused.
- Identities and bindings are implemented in `infra/bootstrap/` and `infra/envs/prod/` (T11.3, T11.6); applying them remains a manual owner step (D-24). The `infra-plan` environment must use **No restriction** for deployment branches and the owner as required reviewer; do not document or configure a `refs/pull/*` environment filter. Production `GCP_SERVICE_ACCOUNT` must reference `kidplanner-api-deploy` by email.

### Required GitHub Environment configuration (owner action)

| Environment  | Variables                                                                                                                                               | Secrets                                                                                                                                     | Notes                                                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `infra-plan` | `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_TF_PLAN_SERVICE_ACCOUNT`, `NEON_ORG_ID` = `org-aged-shadow-48263960`, `GOOGLE_CLIENT_ID`                         | `NEON_API_KEY`, `CLOUDFLARE_API_TOKEN`, `BILLING_ACCOUNT`                                                                                   | Deployment branches: **No restriction**; required reviewer `goncedillo`. The workflow `if` limits credentials to same-repository, owner-actor PRs.                                                                                                                                                                    |
| `production` | `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_TF_APPLY_SERVICE_ACCOUNT`, `GCP_SERVICE_ACCOUNT`, `NEON_ORG_ID` = `org-aged-shadow-48263960`, `GOOGLE_CLIENT_ID` | Current production secrets: `NEON_API_KEY`, `CLOUDFLARE_API_TOKEN`, `BILLING_ACCOUNT`, plus the application values already configured today | `GCP_SERVICE_ACCOUNT` must be `kidplanner-api-deploy@kidplanner-prod.iam.gserviceaccount.com`, replacing the old `kidplanner-ci` value. Remove the duplicate `production` **secret** named `GCP_SERVICE_ACCOUNT`; only the environment **variable** is used. The public Client ID is a variable, not a secret (D-48). |

The production apply plan is uploaded as a run-scoped artifact and consumed only by the second approval-gated apply job. Artifact contents can include provider/state-derived values, so access remains GitHub Actions-read constrained, retention is one day, and no plan is committed. This is less durable than local state but still requires the same trusted-repository controls as the run.

The direct runtime dependencies (`better-auth`, `express`, `kysely`, `pg`) appear both in the workspace dependency graph and in `apps/api/package.json`; the API package manifest must remain deploy-complete because `nx prune api` and the Docker production-only install consume that pruned manifest. Removing the API entries would make the pruned image miss production modules even though the workspace build can still resolve them from the root graph. `pnpm-lock.yaml` duplicates the resulting importer entries by design.

## Secrets model

| Location                                        | Values                                                                                                      | Notes                                                                 |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Personal secret manager                         | Neon API key, Cloudflare token, `age` private key, recovery notes                                           | Human source of truth                                                 |
| GitHub Environments `production` / `infra-plan` | Public `GOOGLE_CLIENT_ID` variable; runtime values and provider credentials remain environment-scoped       | Single public source for web and infra; no GCP JSON key (D-48)        |
| GitHub Environment `production`                 | `DIRECT_DATABASE_URL` (now), `CLOUDFLARE_API_TOKEN`, `NEON_API_KEY` only if needed, R2 scoped creds         | CI-only; no GCP JSON key                                              |
| GCP Secret Manager                              | `DATABASE_URL`, `DIRECT_DATABASE_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `TEM_*`, `age` private key | Runtime + ops; Client ID version managed by OpenTofu (D-19/D-26/D-48) |
| Repo                                            | names/examples only (`.env.example`), never values; public `age` key allowed                                | D-20                                                                  |

## Testing plan

- Jest (pure logic and API units): no new app logic expected; keep existing suites green.
- API integration: migration applies cleanly against a fresh Neon/PG database; auth/config smoke.
- Playwright e2e: existing web-e2e against deployed/staging-like URL (or local with prod-like env) after deploy.
- Infra: `tofu fmt -check`, `tofu validate`, `tofu plan` (CI on PR), manual reviewed `apply`.

## Risks and open questions

- D-28: `kislerdm/neon` provider compatibility with OpenTofu; gate with `init/plan`, fallback to manual Neon + TF only for provider.
- Production web domain is managed by OpenTofu (D-47) and requires the Worker to exist before apply; owner verifies DNS/TLS after apply.
- Production web domain requires owner DNS verification. Cloudflare must expose the web Worker at `my.kidplanner.app`; `workers.dev` remains fallback (D-43). The API uses its Cloud Run `run.app` URL and its custom domain is deferred (D-46).
- Google OAuth authorized origins must be exactly `https://my.kidplanner.app` and `http://localhost:4200`; TEM sender/domain verification still requires owner completion and should be checked before smoke testing (D-29, D-43).
- `DIRECT_DATABASE_URL` is configured and the D-41 strict-migration closure is evidenced in T06; protect the production secret from accidental removal.
- Cloud Run cold starts (`min=0`) vs latency; revisit only if needed.
- GitHub Actions scheduled workflow inactivity (60 days) affects backup workflow (D-19).
- State/secret leakage: never commit tfstate, tfvars with secrets, or keys. Secret payloads are not created in OpenTofu; the Neon resource/provider and plan may still leave API responses or plan metadata in protected state/plan artifacts, so the plan identity has read access to that residual risk. Sensitive bootstrap outputs are marked sensitive and must be read explicitly by the owner. Production secret values remain out of state and are loaded through GCP Secret Manager/GitHub Environment controls in T09.
- State bucket deletion: object `storage.objects.delete` can remove noncurrent versions, so the plan identity intentionally lacks that permission. The bootstrap configuration enables object versioning and uses `force_destroy = false`. No retention policy is configured today; the owner must verify versioning is `enabled` and set/approve a bucket retention period or explicitly record acceptance of version recovery without retention before production apply. The state bucket must remain private with public access prevention enforced.

## Rollout

1. Manual bootstrap (GCP project/bucket/WIF).
2. Neon + secrets + remove D-41 skip (completed; controlled migration verified in T06).
3. Deploy API to Cloud Run; smoke `/api/health`.
4. Deploy web to Workers; smoke sign-in page load + CORS.
5. Configure R2 backups on a GitHub-hosted runner, encrypt with `age` before upload, and run the restore drill (D-44, T10 option A).
6. Configure the Cloudflare web custom domain, DNS and Google OAuth origins; verify TLS, direct Cloud Run API health and web sign-in at `my.kidplanner.app` (owner actions, D-43, D-46).
7. Record evidence and close D-41 / update spec status.
