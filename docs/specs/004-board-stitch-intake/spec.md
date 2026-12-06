# Spec 004: Board and Stitch intake

- **Status**: draft
- **Date**: 2026-12-06
- **Owner**: Gonzalo Cedillo
- **Requirements**: none (process and tooling change)
- **ADRs**: D-34, D-35

## Problem and context

The multi-agent workflow in Spec 003 leaves board synchronization and design intake as future work. This spec isolates that pending PR-3 scope so Spec 003 can close without claiming the board or Stitch integration is implemented (D-34, D-35).

## Objective

Define the GitHub Issues and Project mirror, the repository design-intake documentation, and the designer-agent workflow needed to ingest exported Google Stitch screens into the existing development process.

## User stories

- As the maintainer, I want `/sync-board` to keep GitHub Issues and the project board aligned with spec work so that implementation status has one visible mirror.
- As the maintainer, I want a documented Stitch intake area and spec-template design section so that design assets are traceable from a spec to implementation.
- As the maintainer, I want the designer agent to turn Stitch exports into actionable HeroUI mappings so that the implementation follows the approved design.

## Scope

### In scope

- Add `/sync-board` and the GitHub Issues + Project mirror (D-34).
- Add `docs/designs/README.md` and a Design section in the spec template (D-35).
- Expand the `designer` agent for Stitch intake (D-35).

### Out of scope

- Creating or changing D-34 and D-35 in this documentation-only handoff.
- Product feature implementation.

## Acceptance criteria

### Scenario 1: Board synchronization

- **Given** approved spec work represented in GitHub
- **When** `/sync-board` runs
- **Then** GitHub Issues and the Project mirror reflect the intended status and scope (D-34)

### Scenario 2: Design intake documentation

- **Given** a Stitch design export associated with a spec
- **When** a contributor follows the documented intake
- **Then** the design assets and the spec's Design section are linked and traceable (D-35)

### Scenario 3: Designer output

- **Given** exported Stitch screens
- **When** the designer agent runs the intake workflow
- **Then** it returns the HeroUI component and token mapping plus an implementation checklist without editing product code (D-35)

## Documentation impact

- `requirements.md`: none.
- `domain-model.md`: none.
- `decisions.md`: references D-34 and D-35; no ADRs are created by this spec handoff.
- `AGENTS.md`: pending if the delivered workflow requires agent instructions to change.
