# Plan 011: Workflow simplification

- **Spec**: [spec.md](./spec.md)
- **Status**: approved
- **ADRs**: D-18, D-25, D-26, D-41, D-42, D-49 (accepted)

## Technical approach

Replace the four production workflows (`migrate.yml`, `deploy-api.yml`, `deploy-web.yml`, `infra-apply.yml`) with one top-to-bottom `.github/workflows/release.yml` (D-49).

### Triggers and change detection

- Triggers: push to `main` and `workflow_dispatch`. Production runs only from `main`.
- `changes` job: API, web and infra changes across the entire push range (adds, modifies, renames, deletes). If the range cannot be determined, fail instead of reporting no changes.
- API paths: `apps/api/**`, `libs/**`, and root build inputs (migration files and the API Dockerfile live under `apps/api/**`, so they trigger an API release).
- Web paths: `apps/web/**`, `libs/**`.
- Infra paths: `infra/**`.
- No migration-specific detection: migrations run on every release (D-49).
- Push with no affected component: the `release` job is skipped, so no production approval is requested.
- Manual dispatch: runs the whole release (migrations, infra, API, web).

### Production job order

One `release` job, `environment: production`:

1. Checkout the release SHA; set up the existing Node/pnpm environment.
2. Migrations, on every release. Fails if `DIRECT_DATABASE_URL` is missing or the migration fails.
3. Infra, if affected or on dispatch: WIF apply identity, fresh locked plan, sanitized summary, guards, apply of exactly that saved plan.
4. API, if affected or on dispatch: WIF deploy identity, SHA-tagged image, immutable digest deploy, existing five-attempt health smoke test.
5. Web, if affected or on dispatch: existing build and Wrangler deploy.

Clear job and step names. Keep pinned actions, identities, variables, secrets, versions and smoke-test behaviour. Reauthenticate explicitly when switching GCP identities. No new dependency.

A failed migration, guard, deploy or smoke test stops later steps. Skipped components do not block later ones. Concurrency serialises releases without cancelling a running one; manual dispatch recovers a displaced release.

### Infra guard rules

- Keep the OpenTofu version, WIF apply identity, provider configuration and locked plan/apply.
- Read machine-readable plan data without printing sensitive values. Fail closed on parse errors and unknown actions.
- Reject deletes and replacements. Treat IAM and secret changes as unexpected until an allowlist is approved.
- Publish a sanitized summary; never raw plan JSON, credentials or values. Apply the exact saved plan from the same job.
- Approval precedes the fresh plan. The summary is not a second review; the reviewed PR plan (D-42) and the guards are the controls.

### Per-file changes

- Add `.github/workflows/release.yml`.
- Add `.github/scripts/release_components.sh` for full-range path selection and `.github/scripts/guard_infra_plan.py` for fail-closed OpenTofu plan validation and sanitized summaries. Keep their fixture tests beside them; these are workflow helpers, not Nx application projects.
- Delete `migrate.yml`, `deploy-api.yml`, `deploy-web.yml`, `infra-apply.yml` after transferring their behaviour.
- Keep `infra-pr.yml` and `infra-plan.yml` unchanged.
- `docs/decisions.md`: D-49 accepted; D-25 and D-41 marked superseded by D-49.
- `spec.md`: reflects D-49 with no requirement reference.

## Affected projects

None in Nx source. Workflows operate on `apps/api`, `apps/web`, `libs/` and `infra/`.

## Domain model, API, frontend

None. Immutable-digest deploy and smoke test preserved.

## Data and migrations

No new migration. `pnpm migrate:api` and the direct connection are preserved; migrations run before the API on every release.

## Testing plan

- YAML validity, job conditions, pinned SHAs, identity switching.
- Path detection: multi-commit pushes, each component, shared libs, unrelated files, dispatch.
- Guards: no-op, ordinary change, delete, replacement, IAM, secret, malformed and unknown-action plans; redaction and exact-plan apply.
- Scenarios 1–3, failure propagation, non-main dispatch, overlapping runs.
- Affected Nx checks. Live validation only through an owner-approved controlled production run.

## Risks and open questions

- A displaced pending release is recovered by manual dispatch.
- The fresh infra plan may differ from the reviewed PR plan.
- Conservative guards may block legitimate changes; weak classification may miss sensitive ones.
- The PR-plan workflows keep their current triggers.

## Rollout

PR with workflow, guard tests and docs. After merge, the owner approves a controlled release, checks the sanitized summary and smoke result, and confirms unaffected steps are skipped. Rollback is a reviewed PR; infra or migrations already applied are assessed separately.
