# Spec 011: Workflow simplification

- **Status**: in-progress
- **Date**: 2026-12-26
- **Owner**: Kidplanner
- **Requirements**: none (workflow change; no `FR-*`/`BR-*`/`NFR-*` applies)
- **ADRs**: D-25, D-26, D-41, D-42, D-49 (accepted; D-25 and D-41 superseded)

## Problem and context

GitHub Actions has too many approval gates and redundant runs. Stale plans remain possible, and deploys can be blocked by workflow ordering (D-25, D-26, D-42).

## Objective

Use fewer approvals per release, run workflows only for affected paths, and remove ordering traps while retaining production approval.

## Scope

### In scope

- Workflows in `.github/workflows`.
- GitHub environment usage.

### Out of scope

- Application code.
- Backups, which are deferred under spec 002.

## Acceptance criteria

### Scenario 1: Fewer approvals

- **Given** a production release reaches the production environment
- **When** the release is approved
- **Then** it completes through the release path without redundant approval gates

### Scenario 2: Affected paths only

- **Given** a change outside a workflow's affected paths
- **When** GitHub Actions evaluates the change
- **Then** unrelated infra, web or API workflows do not run

### Scenario 3: No ordering traps

- **Given** an approved production release
- **When** one release component is ready
- **Then** it is not blocked by ordering dependencies on another component

## Approach (D-49)

- One workflow, `release.yml`, for push to `main` and manual dispatch.
- A `changes` job decides which components changed: API, web and infra.
- One `release` job in the `production` environment runs, in order: migrations (always, on every release), infra (if changed), API deploy (if changed), and web deploy (if changed). One approval per release.
- `migrate.yml`, `deploy-api.yml` and `deploy-web.yml` are replaced by `release.yml`. The `workflow_run` trigger is removed.
- Infrastructure joins the release job. The release plans infra on `main`, prints the plan in the job summary, fails on `destroy` or unexpected IAM/secret changes, and applies that plan. The owner's reviewed PR plan (D-42) is the first review; the release approval is the second.
- `infra-apply.yml` is replaced by `release.yml`.
- The owner-only controlled production run is pending. It remains required post-merge evidence, but is not a close gate for this implementation.

## Decided

- Infrastructure joins the release job (owner, 2026-12-27), with the plan guards above.

## Design

- Screens: not applicable; this spec changes workflows and environments only.

## Documentation impact

- `requirements.md`: no change; no requirement reference.
- `domain-model.md`: no change.
- `decisions.md`: D-49 was added as accepted; it supersedes D-25 and D-41 and amends the apply step of D-42 (apply runs in the release job after plan guards).
