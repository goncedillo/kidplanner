# Spec 007: Tasks

- **Status**: in-progress
- **Date**: 2026-12-07
- **Owner**: Gonzalo Cedillo
- **Requirements**: FR-T01, FR-T02, FR-T03, FR-T04 (slice 1); FR-T05, BR-03 deferred to slice 2 (kid marks and approval, spec 009); BR-02, Q-01
- **ADRs**: D-35

## Problem and context

Admins define tasks and assign them to children. A task is simple (done once per period) or multi (done N times). Kids mark tasks done and admins approve them.

## Objective

An admin picks a child, sees their tasks and status, and the admin is notified when a child completes a task.

## User stories

- As an admin, I want to create a simple or multi task so that I can plan the period.
- As an admin, I want to set the repetitions per child for a multi task so that each child gets the right target.
- As an admin, I want to see each child's tasks and status so that I know what is pending.

## Scope

### In scope (slice 1)

- Tasks CRUD in a group with a title and a type `simple` or `multi` (FR-T01, FR-T02, BR-02, Q-01).
- Assign tasks to a group's children; for multi tasks, set the repetitions per child (FR-T03).
- Child task list showing each assigned task with status `pending` (FR-T04).

### Out of scope (slice 2 or later)

- Kid marks a task as done and admin approval (BR-03, spec 009).
- Notification on completion (FR-T05).
- Period closing and rewards (spec 008).

## Acceptance criteria

Use `Given / When / Then` scenarios. Each scenario references the requirement or rule it validates.

### Scenario 1: Multi task needs all repetitions

- **Given** a multi task with 3 repetitions
- **When** 2 are approved
- **Then** the task is not complete (BR-02, Q-01)

### Scenario 2: Done is not approved

- **Given** a kid marks a task done
- **When** the admin has not approved it
- **Then** it stays pending (BR-03)

### Scenario 3: Admin sees status per child

- **Given** a child with tasks
- **When** the admin selects the child
- **Then** the list shows each task's status (FR-T04)

## Design

- Screens: `docs/designs/007-tasks/` (child selection and each child's tasks).
- Responsive (RWD), HEROUI and `DESIGN.md` tokens.

## Documentation impact

- `requirements.md`: no change; FR-T01 to FR-T05 and BR-02/BR-03 cover the rules.
- `domain-model.md`: task, assignment and repetitions (check during Plan).
- `decisions.md`: D-35 for designs.
