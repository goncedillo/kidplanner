# Spec 003: Multi-agent development workflow

- **Status**: done
- **Date**: 2026-12-06
- **Owner**: Gonzalo Cedillo
- **Requirements**: none (process and tooling change)
- **ADRs**: D-31, D-32, D-33

## Problem and context

Feature work already follows the SDD workflow (D-30), but execution is manual: one agent
switches between planning, coding, review and QA without explicit handoffs, iteration
limits or evidence. That causes context drift, unbounded review loops and documentation
that is updated late. We want an orchestrator with specialized subagents, hard
guardrails and human gates, plus a Git/PR flow reviewed by GitHub Copilot.

## Objective

Provide a repeatable multi-agent pipeline (`/feature NNN`) that moves an approved spec
from plan to a reviewed branch and, through a publish gate, to a PR with human gates,
bounded iterations and the documentation updated in the same change.

## User stories

- As the maintainer, I want an orchestrator that runs planner, coder, reviewer and QA in
  order so that each stage has a clear contract and output.
- As the maintainer, I want to approve each stage, or delegate with `--auto`, so that I
  stay in control without becoming a bottleneck.
- As the maintainer, I want iteration and budget limits so that the pipeline never loops
  forever or blocks silently.
- As the maintainer, I want a `designer` subagent so that Google Stitch designs map to
  HEROUI components and tokens.
- As the maintainer, I want to control whether and how the PR is published, so that the
  pipeline never opens it before I approve.
- As the maintainer, I want to opt into CI and Copilot review monitoring with
  `--watch-pr`, so that the default handoff is fast and I decide when to wait.
- As the maintainer, I want CI and Copilot review on every PR so that quality checks are
  consistent and independent.

## Scope

### In scope (PR-1)

- opencode config with an `orchestrator` primary agent and `planner`, `coder`,
  `reviewer`, `qa` and `designer` subagents.
- `/feature` command and `feature-pipeline` skill with stage contracts, gates and
  guardrails.
- Playwright MCP for the QA agent.
- ADR D-31 and the `AGENTS.md` update.
- Optional run state under `.opencode/state/` (gitignored).

### In scope (PR-2)

- PR template and `.github/copilot-instructions.md` (D-32).
- Branch/PR rules, CI gates, no auto-merge and the Copilot review ruleset (D-32).
- Publish gate and flags: `--auto` does not publish, `--auto-pr`, `--ready-pr`,
  `--watch-pr` (D-33).
- Optional CI/review watch and resume from run state (D-33).

### Out of scope

- GitHub Issues + Project sync and the Stitch intake docs are tracked in
  [Spec 004](../004-board-stitch-intake/spec.md) (D-34, D-35).

## Acceptance criteria

### Scenario 1: Config loads

- **Given** the new configuration
- **When** opencode starts
- **Then** it loads without `ConfigInvalidError` and exposes the orchestrator and the
  subagents (D-31)

### Scenario 2: Pipeline stages

- **Given** an approved spec
- **When** I run `/feature NNN`
- **Then** the orchestrator runs planner, coder, reviewer and QA on the branch, then stops
  at the publish gate (D-31, D-33)

### Scenario 3: Human gates

- **Given** a finished stage
- **When** the run is not in auto mode
- **Then** the orchestrator shows the result and asks to advance, auto-run the rest,
  repeat with changes or stop (D-31)

### Scenario 4: Iteration guardrail

- **Given** a loop that reaches the configured limit (default 2)
- **When** the next iteration would start
- **Then** the orchestrator stops and asks with options and a recommendation (D-31)

### Scenario 5: Auto guardrails

- **Given** `--auto`
- **When** the pipeline reaches a forced gate (every N stages, budget exhausted or a
  risk)
- **Then** it stops and asks instead of continuing (D-31)

### Scenario 6: Designer

- **Given** exported Stitch screens
- **When** the designer runs
- **Then** it returns a HEROUI component and token mapping, plus a design checklist,
  without editing code (D-31)

### Scenario 7: PR template

- **Given** a new pull request
- **When** it is opened
- **Then** the template asks for the spec, related IDs, tests and evidence, docs updated,
  risks and rollback (D-32)

### Scenario 8: CI and ruleset gates

- **Given** a pull request to `main`
- **When** CI fails or a review thread is unresolved
- **Then** the `PRs` ruleset blocks the merge; force pushes and branch deletion are
  blocked (D-32)

### Scenario 9: Copilot review

- **Given** a ready pull request to `main` and an account with Copilot code review access
- **When** it is opened or receives a push
- **Then** Copilot reviews it automatically and its findings are advisory; a human owns
  the merge (D-32)

### Scenario 10: Publish gate

- **Given** a run that finished QA
- **When** the pipeline reaches the publish gate
- **Then** no PR exists until the user chooses, and the options are create a draft PR
  (recommended), create a ready PR, do not create a PR, or auto for this run (D-33)

### Scenario 11: Auto PR

- **Given** `--auto-pr`
- **When** the pipeline reaches the publish gate
- **Then** it creates a draft PR without asking; with `--ready-pr` it creates it ready
  (D-33)

### Scenario 12: Watch opt-in

- **Given** no `--watch-pr`
- **When** the PR is published
- **Then** the orchestrator reports the URL and stops without waiting for CI or reviews;
  with `--watch-pr` it watches CI and Copilot review comments and fixes up to the limit (D-33)

### Scenario 13: Resume watch

- **Given** a handoff without `--watch-pr`
- **When** the user asks to watch the PR later
- **Then** the orchestrator resumes the watch from `.opencode/state/NNN-<slug>.json`
  without recreating the PR (D-33)

## Documentation impact

- `requirements.md`: none.
- `domain-model.md`: none.
- `decisions.md`: D-31, D-32, D-33. D-34 and D-35 are referenced by
  [Spec 004](../004-board-stitch-intake/spec.md).
- `AGENTS.md`: multi-agent workflow and Git/PR workflow sections.
- `.github/pull_request_template.md`: PR evidence and docs checklist.
- `.github/copilot-instructions.md`: Copilot review context and focus.
