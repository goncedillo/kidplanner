# Spec 006: Children

- **Status**: in-progress
- **Date**: 2026-12-07
- **Owner**: Gonzalo Cedillo
- **Requirements**: FR-C01, FR-C02, FR-C03 (slice 1); FR-C04, BR-06 deferred to slice 2; BR-05, Q-02, Q-03, Q-06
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

### In scope (slice 1)

- Add children to a group from a list of names, each with a generated login code shown once with a copy action (FR-C01, FR-C02, BR-05).
- List the group's children and edit name, age and amount per period (FR-C03, Q-02).

### Slice 2: regenerate code (FR-C04, BR-06, Q-06)

- The admin regenerates a child's code from the child row. The new code is shown once, under the same one-time reveal and copy rules as slice 1 (FR-C02, D-10).
- The old code stops working immediately: its hash is replaced in the same transaction, so the old code cannot authenticate (BR-06, Q-06).
- The child's history is kept (BR-06).
- Assumption: child sessions do not exist yet (spec 009 is a draft). Session revocation is therefore a no-op in this slice; the spec records it and 009 must revoke sessions (delete all `child_session` rows of the child, D-10) in the same transaction as the hash replacement when they exist. Until then scenario 3's session clause is not verifiable; the old code stops working because its hash is replaced.
- Implemented as `POST /api/groups/:groupId/children/:childId/regenerate-code` (200, `Cache-Control: no-store`), with an inline confirmation step in the UI. History: the child row (id, profile, `createdAt`) is kept; no history tables exist yet.

### Out of scope

- Kid sign-in and session creation or revocation (spec 009).
- Deletion, period editing and task controls.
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

### Scenario 3 (slice 2): Regenerate replaces the old code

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
