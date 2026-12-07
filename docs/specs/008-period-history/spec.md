# Spec 008: Period closing and history

- **Status**: draft
- **Date**: 2026-12-07
- **Owner**: Gonzalo Cedillo
- **Requirements**: FR-P01, FR-P02, FR-P03, FR-P04, BR-01, BR-04, BR-08, Q-01, Q-02, Q-07, Q-08
- **ADRs**: D-35

## Problem and context

At the end of a period the admin closes it and sees each child's total and completed tasks. The reward is computed from them and kept in history.

## Objective

An admin closes the period after a confirmation summary, starts a new one, and reviews past periods' tasks and rewards.

## User stories

- As an admin, I want to see the summary before closing so that I can check it.
- As an admin, I want to view past periods so that I can see what each child earned.

## Scope

### In scope

- Close button and confirmation with each child's total and completed tasks (FR-P01, FR-P02).
- Start a new period (FR-P03).
- History of past periods with tasks and reward (FR-P04, BR-08).
- Reward calculation (BR-01).

### Out of scope

- Payments (Q-07: display only).

## Acceptance criteria

Use `Given / When / Then` scenarios. Each scenario references the requirement or rule it validates.

### Scenario 1: Reward is proportional

- **Given** a child with a 100 amount and 3 of 4 tasks completed
- **When** the period closes
- **Then** the reward is 75 (BR-01)

### Scenario 2: Close shows a summary first

- **Given** an open period
- **When** the admin presses close
- **Then** the summary appears before the period closes (FR-P02)

### Scenario 3: History keeps past periods

- **Given** two closed periods
- **When** the admin opens history
- **Then** both periods show tasks and reward (FR-P04, BR-08)

## Design

- Screens: `docs/designs/008-period-history/` (history of tasks and rewards). The close and confirmation screens are not designed yet; the spec stays open for them (FR-P01, FR-P02).
- Responsive (RWD), HEROUI and `DESIGN.md` tokens.

## Documentation impact

- `requirements.md`: no change; FR-P01 to FR-P04, BR-01, BR-04, BR-08 cover the rules.
- `domain-model.md`: period and reward calculation (existing section).
- `decisions.md`: D-35 for designs.
