# Spec 005: Groups

- **Status**: draft
- **Date**: 2026-12-07
- **Owner**: Gonzalo Cedillo
- **Requirements**: FR-G02, FR-G03, FR-G04, FR-G05, FR-G06, FR-G07, BR-07, Q-04, Q-05, Q-08, Q-09
- **ADRs**: D-35

## Problem and context

Admins create and manage groups. A group has a name, a read-only generated code that other admins can use to join, a period setting, and an owner who can remove admins or delete the group.

## Objective

An admin can create a group, share its code, change its period and, as owner, remove admins or delete the group after typing its name.

## User stories

- As an admin, I want to create a group and see its code so that I can share it with another parent.
- As the group owner, I want to remove an admin so that only trusted adults manage the group.
- As an admin, I want to change the period setting so that the group can close daily, weekly or monthly.
- As the group owner, I want to delete the group after confirming its name so that I do not delete it by accident.

## Scope

### In scope

- Create a group with name and generated code (FR-G02, FR-G03).
- Join through a shared code with admin permissions (FR-G04, Q-05).
- Owner removes other admins (FR-G05).
- Change the period setting (FR-G07, Q-08).
- Owner deletes the group with name confirmation and cascade (FR-G06, BR-07, Q-09).

### Out of scope

- Children and tasks (specs 006 and 007).
- Period closing and history (spec 008).

## Acceptance criteria

Use `Given / When / Then` scenarios. Each scenario references the requirement or rule it validates.

### Scenario 1: Create a group

- **Given** a signed-in admin
- **When** they create a group named "Casa"
- **Then** the group exists with a read-only code (FR-G02, FR-G03)

### Scenario 2: Join with a shared code

- **Given** a group code
- **When** another admin enters it
- **Then** they join with the same permissions as the other admins (FR-G04, Q-05)

### Scenario 3: Owner removes an admin

- **Given** the owner of a group with two admins
- **When** the owner removes the second admin
- **Then** that admin loses access to the group (FR-G05)

### Scenario 4: Delete needs the name

- **Given** the owner opens delete
- **When** the typed name does not match
- **Then** deletion is blocked; when it matches, all group data is removed (FR-G06, BR-07)

## Design

- Screens: `docs/designs/005-groups/` (create group, group code, admin management, period, delete).
- Responsive (RWD), HEROUI and `DESIGN.md` tokens.

## Documentation impact

- `requirements.md`: no change; FR-G02 to FR-G07 and BR-07 cover the rules.
- `domain-model.md`: group, admin membership and owner role (check during Plan).
- `decisions.md`: D-35 for designs.
