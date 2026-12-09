# Tasks 010: Infrastructure as code (prod bootstrap)

- **Spec**: [spec.md](./spec.md)
- **Plan**: [plan.md](./plan.md)

Ordered checklist. Each task references what it implements. Each slice must end with its applicable checks green; record cloud-dependent checks that remain pending and their prerequisites.

## Tasks

- [x] T01 Confirm non-secret bootstrap inputs (GCP project `kidplanner-prod`, billing, private EU bucket location/name, Neon Frankfurt, account/repository identities, cost limits and no-domain origins as available) and record them in the spec; verify owner approval before provisioning (D-24, D-07, NFR-06).
- [x] T02 Create the unprovisioned `infra/` scaffold: `bootstrap/`, `modules/`, `envs/prod/`, pinned OpenTofu/providers and lockfile policy. Check formatting and backend-disabled initialization/validation of configured roots; do not apply (D-24, D-27, NFR-06).
- [x] T03 Bootstrap GCP project, billing link, required APIs and private versioned EU GCS state bucket; document secure local-to-remote state migration and recovery, then review the plan and verify bucket settings (D-24, NFR-06, NFR-07).
- [x] T04 Configure GitHub OIDC/WIF for GCP without JSON keys; document and verify restricted identity bindings and service account roles (D-26, NFR-07).
- [x] T05 Gate pinned `kislerdm/neon` with `init`/`plan` before resource creation; resolve the D-27/D-28 fallback conflict if it fails. Create Neon Postgres 17 in `aws-eu-central-1` and verify pooled/direct endpoints without exposing them (D-07, D-18, D-27, D-28, NFR-06).
- [ ] T06 Store `DIRECT_DATABASE_URL` in GitHub Environment `production` and remove the migrate skip. Verify a controlled successful migration and missing-secret failure; close D-41 only after evidence exists (D-18, D-25, D-41, NFR-07).
- [x] T07 Provision GCP runtime: Artifact Registry, Cloud Run in `europe-southwest1`, Secret Manager, IAM, budgets and approved `max-instances`; review the plan and verify configuration and release ownership (D-08, D-20, D-24, D-25, NFR-06, NFR-07).
- [x] T08 Configure Cloudflare Worker Static Assets, SPA fallback and CI deployment to `*.workers.dev`; verify asset serving and the release/IaC ownership boundary (D-21, D-23, D-25, NFR-06).
- [ ] T09 Wire runtime secrets and configuration: `VITE_API_URL`, confirmed production CORS/trusted origin, `BETTER_AUTH` and TEM secrets. Verify least-privilege access and configuration without logging secret values (D-20, D-23, D-26, D-29, NFR-07).
- [ ] T10 Complete the R2 backup slice with spec 002: EU jurisdiction, private bucket, 30-day lifecycle, direct-endpoint dumps, `age` encryption, daily workflow, monitoring and monthly restore drill. Verify runner location and transient-data controls before production use (D-12, D-18, D-19, NFR-06, NFR-07, NFR-09).
- [ ] T11 Harden CI and automate releases (D-24, D-25, D-26, D-28, D-42, NFR-07).
  - [x] T11.1 Pin OpenTofu 1.13.11 and validate lockfile use; verify CI contains no `init -upgrade` (D-24, D-28, NFR-07).
  - [x] T11.2 Add credential-free fork PR checks using `pull_request`; verify forks receive neither WIF nor secrets and no untrusted PR code runs under `pull_request_target` (D-26, D-42, NFR-07).
  - [x] T11.3 Added `kidplanner-tf-plan` with viewer/state read access and `kidplanner-tf-apply` with production resource roles; extended the existing WIF provider for only main+`production` or pull-ref+`infra-plan`, with environment-scoped bindings. Added owner-reviewed same-repository PR planning and approval-gated main apply workflows; the latter uploads, downloads and applies the exact plan artifact with no `init -upgrade` (D-24, D-26, D-28, D-42, NFR-07). Offline checks passed for both roots; cloud IAM/plan/apply checks were not run. Owner checklist: apply `infra/bootstrap`; configure `infra-plan` deployment branches as **No restriction** with required reviewer `gonzalocedillo`; set its provider/plan-SA variables and Neon/Cloudflare secrets; keep production deployment branches restricted to `main`; then verify an owner same-repository PR plan plus an approval-gated main apply.
  - [x] T11.4 Add main and manual web deployment: Nx build with the Cloud Run API URL, then Wrangler with production environment secrets; verify build configuration and trigger guards (D-21, D-23, D-25, NFR-07).
  - [x] T11.5 Wire migration completion to API release for the exact main SHA, including manual dispatch; `migrate.yml` uses the single `migrate-main` concurrency group with cancellation disabled to serialize migrations across commits (D-18), while web/API releases remain serialized in the separate `production-release` group. GitHub keeps one pending migration run and the exact-SHA release gate rejects superseded evidence. For manual dispatch, `github.rest.actions.getWorkflowRun` supplies the run's current `run_attempt`, and the verified `getWorkflowRunAttempt` Octokit method confirms that attempt's conclusion and `head_sha`; branch, event, workflow name and exact SHA checks remain required. The method was verified offline against the actions/github-script v7 runtime contract (`@octokit/rest` generated Actions endpoints), with no `listWorkflowRunAttempts` method used. Verify success permits release, and failed, skipped, cancelled, missing or stale migration evidence blocks it. Restrict the `production` GitHub Environment deployment branch rule to `main`; owner verification remains required before production use. Do not run a migration during T11 (D-18, D-25, D-41, NFR-07).
  - [x] T11.6 Added the dedicated `kidplanner-api-deploy` identity, main+`production` WIF binding, and registry-writer/service-developer/runtime-SA grants at repository, service and runtime-SA scope. Added a versioned multi-stage `apps/api/Dockerfile` with digest-pinned Node 24, Nx prune/build, frozen production-only runtime install, non-root `node` user and port 3000; `.dockerignore` excludes environment files, dependencies, VCS, docs and infrastructure. `deploy-api.yml` retains the migration evidence gate, uses pinned WIF actions, builds from the committed Dockerfile, pushes a SHA tag and is prepared to deploy its immutable digest to `kidplanner-api` in `europe-southwest1`, but remains disabled with `if: false` (D-08, D-25, D-26, NFR-06, NFR-07). Offline `docker build -f apps/api/Dockerfile -t kidplanner-api:offline-check .` passed. A secret-free container smoke exited 1 with the expected `DATABASE_URL is required`; the image runs as `node`, exposes 3000 and the container was removed. Workflow Prettier, OpenTofu format/init/validate and affected Nx lint/typecheck/test/build passed; no push, cloud release or IAM check was run. Owner must apply bootstrap and production IAM manually, set the production `GCP_WORKLOAD_IDENTITY_PROVIDER` and `GCP_SERVICE_ACCOUNT` GitHub Environment variables, verify approval and migration evidence gates, then enable the deploy job for a controlled release.
  - [x] T11.7 Record static/event-path checks, pending cloud checks and the workflow/SHA evidence required by T12; do not record secrets or personal data (D-24, D-25, D-26, NFR-07).

### T11 verification note

- **Static checks:** Prettier checks cover all changed YAML and Markdown; repository searches verify the OpenTofu pin, `pull_request` event, read-only permissions, absence of `pull_request_target` and `tofu init -upgrade` commands, and the exact migration SHA gate. `actionlint` remains unavailable in the execution environment.
- **Event paths:** successful `Database migration` runs on `main` can reach the disabled API deployment skeleton only when workflow identity, event, branch, conclusion and head SHA match. Failed, cancelled, skipped, stale-SHA, missing and manual-only evidence cannot reach deployment. No migration is executed by these offline checks.
- **Pending cloud checks (T12):** provision and verify `DIRECT_DATABASE_URL`; run controlled migration success and missing-secret failure; verify Cloudflare `production` secrets, web release, API WIF/image/deploy after T11.6, health and sign-in smoke tests. Preserve the migration workflow run URL, conclusion and exact main `head_sha` as evidence without recording secrets or personal data.
- [ ] T12 Run and record migration, API health, web load/sign-in and backup restore smoke tests; record evidence without secrets or personal data and update the affected docs (NFR-06, NFR-07, NFR-09).

## Verification

- [ ] `pnpm nx affected -t lint`
- [ ] `pnpm nx affected -t test`
- [ ] `pnpm nx affected -t build`
- [ ] `pnpm nx affected -t e2e`
- [ ] `tofu fmt -check`, initialization and `tofu validate` for applicable roots; credentialed `tofu plan` reviewed before apply
- [ ] Production smoke tests and backup restore evidence recorded
- [ ] Docs updated and listed
