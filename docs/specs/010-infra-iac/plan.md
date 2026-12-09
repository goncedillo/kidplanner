# Plan 010: Infrastructure as code (prod bootstrap)

- **Spec**: [spec.md](./spec.md)
- **Status**: draft
- **ADRs**: D-07, D-08, D-12, D-18, D-19, D-20, D-21, D-22, D-23, D-24, D-25, D-26, D-27, D-28, D-29, D-41

## Technical approach

Implement infrastructure in small, independently verifiable slices under `infra/` with OpenTofu (D-27). Keep a single owner per concern (D-25): IaC owns durable infrastructure; CI owns container image and static-asset releases. Do not commit credentials, secret tfvars or state. Avoid putting secret values into state; protect the remote state bucket and access to it.

Run the D-28 provider gate (`kislerdm/neon` with `init`/`plan`) before creating resources. D-27 prescribes a Terraform fallback and D-28 permits manual Neon creation: stop and obtain a reconciled decision if the gate fails. Do not silently select a fallback or change an accepted ADR.

Each slice ends with its applicable checks green. Distinguish offline scaffold checks from credentialed plans, applies and production smoke tests; record unavailable checks and their prerequisites rather than claiming they passed.

`prod` only. No domain: API stays on `*.run.app` (D-23), web on `*.workers.dev` (D-21). Resource name prefix: `kidplanner-prod`.

## Affected projects

- `apps/api`: Docker/runtime env contract only if needed; no provider SDKs.
- `apps/web`: build-time `VITE_API_URL` / CORS origin alignment.
- `libs/`: none expected.
- `infra/`: new scaffold (bootstrap + modules + envs/prod).
- `.github/workflows/`: migrate strictness (D-41 close), deploy workflows, infra plan/apply.

## Domain model changes

None.

## API changes

None (deployment/config only). CORS/trusted origins must include the real `*.workers.dev` origin and localhost.

## Data and migrations

- Neon Postgres 17 in Frankfurt (`aws-eu-central-1`) (D-07).
- `DATABASE_URL` pooled for API; `DIRECT_DATABASE_URL` direct for migrations/backups (D-18).
- Migrations continue via `kysely-ctl` in CI before deploy (D-25). D-41 skip removed once secret exists.

## Frontend changes

No UI feature changes. Build/deploy config: API base URL and allowed origin.

## Slice plan

1. **Bootstrap (manual, owner):** GCP project `kidplanner-prod`, billing, APIs, versioned private GCS state bucket (EU), local `tofu` apply. Credentials in personal secret manager.
2. **Neon DB:** create prod DB (provider gate D-28). Capture pooled/direct URLs. Store `DIRECT_DATABASE_URL` in GitHub Environment `production` (+ later Secret Manager). PR to remove D-41 skip.
3. **GCP runtime:** Artifact Registry, Cloud Run (`europe-southwest1`, `min=0`, `max-instances` guardrail), Secret Manager, IAM, budgets, WIF for GitHub Actions.
4. **Cloudflare web:** Worker Static Assets `*.workers.dev`, SPA fallback, CI deploy with wrangler; scoped API token.
5. **Backups (spec 002):** R2 EU bucket + lifecycle 30d, `age` encryption, backup/restore workflows, WIF/SM integration.
6. **Domain later:** Cloudflare DNS/TLS + origin/CORS updates (out of this slice).

## T11: CI and deployment automation

T11 changes GitHub Actions only. It does not apply infrastructure, run migrations, enable runtime secrets or configure a custom domain (D-24, D-25).

- **Infrastructure:** pin OpenTofu 1.13.11, use the committed lockfile, never `init -upgrade` in CI (D-27, D-28). Forks get only credential-free format and backend-disabled validation (D-42). Trusted PR plans use the protected `infra-plan` environment and a read-only plan identity; main apply uses `production` approval and a separate apply identity (T11.3). The bootstrap identities must still be applied manually by the owner before cloud workflows can run.
- **Web:** on `main` and approved `workflow_dispatch`, Nx build with `VITE_API_URL=https://kidplanner-api-rj6udkkfjq-no.a.run.app`, then Wrangler with Cloudflare secrets scoped to the deploy step from `production` (D-20, D-21, D-23, D-25). The redundant root `deploy:web` script is removed because Wrangler is not a dev dependency and the documented deployment path already uses CI.
- **API:** build and push to the `kidplanner` Artifact Registry in `europe-southwest1`; deploy the digest to Cloud Run `kidplanner-api` via WIF using `GCP_WORKLOAD_IDENTITY_PROVIDER` and `GCP_SERVICE_ACCOUNT` (D-08, D-25, D-26). Manual migration evidence must be the successful latest attempt for that run.
- **Ordering:** `migrate.yml` uses the single `migrate-main` concurrency group with cancellation disabled (D-18), serializing migrations across `main` commits. GitHub concurrency keeps at most one pending run and replaces an older pending run with a newer one; the running migration is not cancelled. The API release gate still requires migration evidence for the exact release SHA, so a superseded pending migration cannot authorize that commit. Web and API releases remain serialized in the separate `production-release` group with cancellation disabled. Failed, cancelled, skipped, missing or stale evidence blocks deploy. T11 wires this but does not execute a migration.
- **Environment guard:** the GitHub Environment `production` deployment branch rule must be restricted to `main`. This is a manual repository setting, required alongside workflow job guards so `workflow_dispatch` from another branch cannot reach production secrets; the owner must verify it before production use (D-25, D-26, NFR-07).
- **Trust:** verify workflow identity, event, branch, conclusion, latest attempt and SHA before checkout or deploy; serialize production releases and recheck freshness after approval. Third-party actions in workflows that can receive production secrets are pinned to full commit SHAs with version comments. Mutable action tags elsewhere remain an accepted risk outside T11 scope and must be migrated to full SHAs when those workflows are next changed.
- **Verification:** validate workflow syntax and conditions offline; test fork, trusted PR, approval, migration success/failure/skipped, missing and stale-SHA paths. Cloud checks stay pending until credentials and T06 evidence exist.

## T11 identity decisions (2026-12-09)

- Repository: `goncedillo/kidplanner`. WIF accepts only `refs/heads/main` with environment `production` (apply and deploy); same-repo PRs use a separate plan environment; forks get no credentials (D-42).
- The plan identity may read `NEON_API_KEY` and the Cloudflare token only inside the protected plan environment, and only for same-repo PRs.
- API deployment uses a dedicated service account, separate from plan and apply identities. `kidplanner-ci` is not reused.
- Identities and bindings are implemented in `infra/bootstrap/` (T11.3, T11.6); applying them remains a manual owner step (D-24). The `infra-plan` environment must be created as a protected environment, and production `GCP_SERVICE_ACCOUNT` must reference `kidplanner-api-deploy` by name.

## Secrets model

| Location                        | Values                                                                                              | Notes                     |
| ------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------- |
| Personal secret manager         | Neon API key, Cloudflare token, `age` private key, recovery notes                                   | Human source of truth     |
| GitHub Environment `production` | `DIRECT_DATABASE_URL` (now), `CLOUDFLARE_API_TOKEN`, `NEON_API_KEY` only if needed, R2 scoped creds | CI-only; no GCP JSON key  |
| GCP Secret Manager              | `DATABASE_URL`, `DIRECT_DATABASE_URL`, `BETTER_AUTH_SECRET`, `TEM_*`, `age` private key             | Runtime + ops (D-19/D-26) |
| Repo                            | names/examples only (`.env.example`), never values; public `age` key allowed                        | D-20                      |

## Testing plan

- Jest (pure logic and API units): no new app logic expected; keep existing suites green.
- API integration: migration applies cleanly against a fresh Neon/PG database; auth/config smoke.
- Playwright e2e: existing web-e2e against deployed/staging-like URL (or local with prod-like env) after deploy.
- Infra: `tofu fmt -check`, `tofu validate`, `tofu plan` (CI on PR), manual reviewed `apply`.

## Risks and open questions

- D-28: `kislerdm/neon` provider compatibility with OpenTofu; gate with `init/plan`, fallback to manual Neon + TF only for provider.
- No domain: TEM sender/domain verification and Google OAuth authorized origins need concrete `*.workers.dev` / `*.run.app` values; confirm before smoke test.
- `DIRECT_DATABASE_URL` currently absent (D-41): must not be forgotten after Neon creation.
- Cloud Run cold starts (`min=0`) vs latency; revisit only if needed.
- GitHub Actions scheduled workflow inactivity (60 days) affects backup workflow (D-19).
- State/secret leakage: never commit tfstate, tfvars with secrets, or keys.

## Rollout

1. Manual bootstrap (GCP project/bucket/WIF).
2. Neon + secrets + remove D-41 skip (verify migrate workflow).
3. Deploy API to Cloud Run; smoke `/health`.
4. Deploy web to Workers; smoke sign-in page load + CORS.
5. Configure R2 backups + restore drill.
6. Record evidence and close D-41 / update spec status.
