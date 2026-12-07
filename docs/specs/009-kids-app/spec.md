# Spec 009: Kids app

- **Status**: draft
- **Date**: 2026-12-07
- **Owner**: Gonzalo Cedillo
- **Requirements**: FR-K01, FR-K02, FR-K03, FR-K04, FR-K05, FR-K06, BR-03, NFR-01
- **ADRs**: D-10, D-35

## Problem and context

Kids sign in with their code and see their tasks and progress. They mark tasks done; admins approve them.

## Objective

A kid signs in with their code, sees the current period's tasks, marks them done, and sees the result at close.

## User stories

- As a kid, I want to sign in with my code so that I can see my tasks.
- As a kid, I want to mark a task done so that my parent can approve it.
- As a kid, I want to see my progress and the result at close so that I know what I earned.

## Scope

### In scope

- Kid sign-in with the code; enables the kid path of the switch from spec 001 (FR-K01).
- Task list for the current period (FR-K02), done and approved tasks (FR-K03).
- Mark done, pending approval (FR-K04).
- Notification on approval (FR-K05).
- Result at close (FR-K06).

### Out of scope

- Admin screens (specs 005 to 008).

## Acceptance criteria

Use `Given / When / Then` scenarios. Each scenario references the requirement or rule it validates.

### Scenario 1: Kid signs in with code

- **Given** a valid child code
- **When** the kid enters it
- **Then** the child's name is shown and the session persists (FR-K01)

### Scenario 2: Done is pending

- **Given** a task in the list
- **When** the kid marks it done
- **Then** it shows as pending approval (FR-K04, BR-03)

### Scenario 3: Approval notifies the kid

- **Given** a pending task
- **When** the admin approves it
- **Then** the kid gets a notification (FR-K05)

## Design

- Screens: `docs/designs/009-kids-app/` (kid sign-in and kid tasks with progress).
- Responsive (RWD), HEROUI and `DESIGN.md` tokens.

## Documentation impact

- `requirements.md`: no change; FR-K01 to FR-K06 cover the rules.
- `decisions.md`: D-10 for codes; D-35 for designs.
