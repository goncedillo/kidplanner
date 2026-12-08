# Tasks 010: Infrastructure as code (prod bootstrap)

- **Spec**: [spec.md](./spec.md)
- **Plan**: [plan.md](./plan.md)

Ordered checklist. Each task references what it implements. Each slice must end with its applicable checks green; record cloud-dependent checks that remain pending and their prerequisites.

## Tasks

- [ ] T01 Confirm non-secret bootstrap inputs (GCP project `kidplanner-prod`, billing, private EU bucket location/name, Neon Frankfurt, account/repository identities, cost limits and no-domain origins as available) and record them in the spec; verify owner approval before provisioning (D-24, D-07, NFR-06).
- [x] T02 Create the unprovisioned `infra/` scaffold: `bootstrap/`, `modules/`, `envs/prod/`, pinned OpenTofu/providers and lockfile policy. Check formatting and backend-disabled initialization/validation of configured roots; do not apply (D-24, D-27, NFR-06).
- [ ] T03 Bootstrap GCP project, billing link, required APIs and private versioned EU GCS state bucket; document secure local-to-remote state migration and recovery, then review the plan and verify bucket settings (D-24, NFR-06, NFR-07).
- [ ] T04 Configure GitHub OIDC/WIF for GCP without JSON keys; document and verify restricted identity bindings and service account roles (D-26, NFR-07).
- [ ] T05 Gate pinned `kislerdm/neon` with `init`/`plan` before resource creation; resolve the D-27/D-28 fallback conflict if it fails. Create Neon Postgres 17 in `aws-eu-central-1` and verify pooled/direct endpoints without exposing them (D-07, D-18, D-27, D-28, NFR-06).
- [ ] T06 Store `DIRECT_DATABASE_URL` in GitHub Environment `production` and remove the migrate skip. Verify a controlled successful migration and missing-secret failure; close D-41 only after evidence exists (D-18, D-25, D-41, NFR-07).
- [ ] T07 Provision GCP runtime: Artifact Registry, Cloud Run in `europe-southwest1`, Secret Manager, IAM, budgets and approved `max-instances`; review the plan and verify configuration and release ownership (D-08, D-20, D-24, D-25, NFR-06, NFR-07).
- [ ] T08 Configure Cloudflare Worker Static Assets, SPA fallback and CI deployment to `*.workers.dev`; verify asset serving and the release/IaC ownership boundary (D-21, D-23, D-25, NFR-06).
- [ ] T09 Wire runtime secrets and configuration: `VITE_API_URL`, confirmed production CORS/trusted origin, `BETTER_AUTH` and TEM secrets. Verify least-privilege access and configuration without logging secret values (D-20, D-23, D-26, D-29, NFR-07).
- [ ] T10 Complete the R2 backup slice with spec 002: EU jurisdiction, private bucket, 30-day lifecycle, direct-endpoint dumps, `age` encryption, daily workflow, monitoring and monthly restore drill. Verify runner location and transient-data controls before production use (D-12, D-18, D-19, NFR-06, NFR-07, NFR-09).
- [ ] T11 Harden CI: infra plan on PR and apply on main behind approval; no `init -upgrade` in CI. Restrict credential exposure on untrusted PRs and verify migrations complete before API deployment (D-24, D-25, D-26, D-28, NFR-07).
- [ ] T12 Run and record migration, API health, web load/sign-in and backup restore smoke tests; record evidence without secrets or personal data and update the affected docs (NFR-06, NFR-07, NFR-09).

## Verification

- [ ] `pnpm nx affected -t lint`
- [ ] `pnpm nx affected -t test`
- [ ] `pnpm nx affected -t build`
- [ ] `pnpm nx affected -t e2e`
- [ ] `tofu fmt -check`, initialization and `tofu validate` for applicable roots; credentialed `tofu plan` reviewed before apply
- [ ] Production smoke tests and backup restore evidence recorded
- [ ] Docs updated and listed
