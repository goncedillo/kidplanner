# Spec 006: Children

- **Status**: draft
- **Date**: 2026-12-07
- **Owner**: Gonzalo Cedillo
- **Requirements**: FR-C01, FR-C02, FR-C03, FR-C04, BR-05, BR-06, Q-02, Q-03, Q-06
- **ADRs**: D-10, D-35

## Problem and context

Admins add children to a group. Each child gets a login code shown once, and the admin can edit the child or regenerate the code.

## Objective

An admin adds children with name, age and amount per period, copies each code once, and can regenerate a code that revokes old sessions.

## User stories

- As an admin, I want to add children from a list of names so that I can set up a group quickly.
- As an admin, I want each child's code shown once with a copy action so that I can pass it on.
- As an admin, I want to regenerate a child's code so that a leaked code stops working.

## Scope

### In scope

- Add children from a list of names, each with a generated code (FR-C02).
- Edit name, age and amount per period (FR-C03).
- Regenerate a code; old code and sessions stop; history kept (FR-C04, BR-06).

### Out of scope

- Kid sign-in with the code (spec 009).
- Task assignment (spec 007).

## Acceptance criteria

Use `Given / When / Then` scenarios. Each scenario references the requirement or rule it validates.

### Scenario 1: Add children from a list

- **Given** a group
- **When** the admin adds three names
- **Then** three children exist, each with a code shown once (FR-C02)

### Scenario 2: Code is not shown again

- **Given** a child was created
- **When** the admin opens the child later
- **Then** the code is not displayed again (FR-C02, D-10)

### Scenario 3: Regenerate revokes the old code

- **Given** a child with an active session
- **When** the admin regenerates the code
- **Then** the old code and the session stop working and history remains (FR-C04, BR-06)

## Design

- Screens: `docs/designs/006-children/` (add children, child edit and code regeneration).
- Responsive (RWD), HEROUI and `DESIGN.md` tokens.

## Documentation impact

- `requirements.md`: no change; FR-C01 to FR-C04 and BR-05/BR-06 cover the rules.
- `domain-model.md`: child and login code (check during Plan).
- `decisions.md`: D-10 for codes; D-35 for designs.
