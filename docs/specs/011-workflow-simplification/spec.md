# Spec 011: Workflow simplification

- **Status**: draft
- **Date**: 2026-12-26
- **Owner**: Kidplanner
- **Requirements**: NFR-07
- **ADRs**: D-25, D-26, D-42

## Problem and context

GitHub Actions has too many approval gates and redundant runs. Stale plans remain possible, and deploys can be blocked by workflow ordering (NFR-07, D-25, D-26, D-42).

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

- **Given** a production release reaches the production environment (NFR-07)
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

## Design

- Screens: not applicable; this spec changes workflows and environments only.

## Documentation impact

- `requirements.md`: no change; references NFR-07.
- `domain-model.md`: no change.
- `decisions.md`: no change; references D-25, D-26 and D-42.
