# Tasks 010: Infrastructure as code (prod bootstrap)

- **Spec**: [spec.md](./spec.md)
- **Plan**: [plan.md](./plan.md)

Ordered checklist. Each task references what it implements.

## Tasks

- [ ] T01 Confirm bootstrap inputs (GCP project `kidplanner-prod`, EU bucket region, Neon region Frankfurt, no-domain origins) and record in spec (D-24, D-07)
- [ ] T02 Create `infra/` scaffold: `bootstrap/`, `modules/`, `envs/prod/`, pinned OpenTofu/providers, lockfile policy (D-24, D-27)
- [ ] T03 Bootstrap GCP: project, billing link, required APIs, private versioned GCS state bucket (D-24, NFR-06)
- [ ] T04 Configure GitHub OIDC/WIF for GCP (no JSON key) and document service account roles (D-26)
- [ ] T05 Neon prod slice: Postgres 17 in `aws-eu-central-1`, pooled/direct URLs; gate `kislerdm/neon` with `init/plan` (D-07, D-18, D-28)
- [ ] T06 Store `DIRECT_DATABASE_URL` in GitHub Environment `production` and remove migrate skip (close D-41) (D-18, D-25, D-41)
- [ ] T07 GCP runtime slice: Artifact Registry, Cloud Run `europe-southwest1`, Secret Manager, IAM, budgets, `max-instances` guardrail (D-08, D-20, D-24, D-25)
- [ ] T08 Cloudflare web slice: Worker Static Assets `*.workers.dev`, SPA fallback, CI deploy (D-21, D-23, D-25)
- [ ] T09 Wire runtime secrets/config: `VITE_API_URL`, CORS/trusted origins, `BETTER_AUTH`/TEM secrets in Secret Manager (D-20, D-23, D-26, D-29)
- [ ] T10 R2 backup slice (spec 002): EU bucket, lifecycle 30d, `age` encryption, workflows, restore drill (D-12, D-19, NFR-06, NFR-07, NFR-09)
- [ ] T11 CI hardening: infra `plan` on PR / `apply` on main with approval; no `init -upgrade` in CI (D-24, D-26, D-28)
- [ ] T12 Smoke tests: migration workflow, `/health`, web load/sign-in, backup restore; record evidence (NFR-09)

## Verification

- [ ] `pnpm nx affected -t lint`
- [ ] `pnpm nx affected -t test`
- [ ] `pnpm nx affected -t build`
- [ ] `pnpm nx affected -t e2e`
- [ ] `tofu fmt -check` / `tofu validate` / `tofu plan` (infra)
- [ ] Docs updated and listed
