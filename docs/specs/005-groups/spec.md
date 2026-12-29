# Spec 005: Groups

- **Status**: in-progress
- **Date**: 2026-12-07
- **Owner**: Gonzalo Cedillo
- **Requirements**: FR-G02, FR-G03 (slice 1 of this spec; FR-G04 to FR-G07 and BR-07 are deferred to a follow-up slice), Q-04, Q-08
- **ADRs**: D-35, D-51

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

### In scope (slice 1)

- Groups page: list the groups the admin belongs to and create a new group (FR-G02, Q-04).
- Each group has a name and a generated, read-only code (FR-G03).
- Period setting shown with its default `weekly` (Q-08, read only in this slice).

### Out of scope

- Join through a shared code (FR-G04, Q-05): follow-up slice.
- Owner removes admins (FR-G05), changing the period (FR-G07) and owner deletes the group with cascade (FR-G06, BR-07, Q-09): follow-up slices.
- Children and tasks (specs 006 and 007).
- Period closing and history (spec 008).

## Acceptance criteria

Use `Given / When / Then` scenarios. Each scenario references the requirement or rule it validates.

### Scenario 1: Create a group

- **Given** a signed-in admin
- **When** they create a group named "Casa"
- **Then** the group exists with a read-only code (FR-G02, FR-G03)

### Scenario 1b: Groups list

- **Given** an admin who created two groups
- **When** they open the groups page
- **Then** both groups are listed with their names and codes (FR-G02, FR-G03, Q-04)

### Scenario 2 (deferred to a follow-up slice): Join with a shared code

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
- `admin-auth.spec.ts`: the intentional groups-page heading is now "Mis grupos" instead of the former generic "Panel de administración".
- `domain-model.md`: group, admin membership and owner role (check during Plan).
- `decisions.md`: D-35 for designs.
