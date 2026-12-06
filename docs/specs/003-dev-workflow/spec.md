# Spec 003: Multi-agent development workflow

- **Status**: in-progress
- **Date**: 2026-12-06
- **Owner**: Gonzalo Cedillo
- **Requirements**: none (process and tooling change)
- **ADRs**: D-31, D-32 (D-33 and D-34 arrive in PR-3)

## Problem and context

Feature work already follows the SDD workflow (D-30), but execution is manual: one agent
switches between planning, coding, review and QA without explicit handoffs, iteration
limits or evidence. That causes context drift, unbounded review loops and documentation
that is updated late. We want an orchestrator with specialized subagents, hard
guardrails and human gates, plus a Git/PR flow reviewed by GitHub Copilot.

## Objective

Provide a repeatable multi-agent pipeline (`/feature NNN`) that moves an approved spec
from plan to a draft PR with human gates, bounded iterations and the documentation
updated in the same change.

## User stories

- As the maintainer, I want an orchestrator that runs planner, coder, reviewer and QA in
  order so that each stage has a clear contract and output.
- As the maintainer, I want to approve each stage, or delegate with `--auto`, so that I
  stay in control without becoming a bottleneck.
- As the maintainer, I want iteration and budget limits so that the pipeline never loops
  forever or blocks silently.
- As the maintainer, I want a `designer` subagent so that Google Stitch designs map to
  HEROUI components and tokens.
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

### Out of scope (PR-3)

- GitHub Issues + Project sync and the Stitch intake docs (D-33, D-34, PR-3).

## Acceptance criteria

### Scenario 1: Config loads

- **Given** the new configuration
- **When** opencode starts
- **Then** it loads without `ConfigInvalidError` and exposes the orchestrator and the
  subagents (D-31)

### Scenario 2: Pipeline stages

- **Given** an approved spec
- **When** I run `/feature NNN`
- **Then** the orchestrator runs planner, coder, reviewer and QA, and stops at a draft PR
  (D-31)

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

## Documentation impact

- `requirements.md`: none.
- `domain-model.md`: none.
- `decisions.md`: D-31, D-32; D-33 and D-34 in PR-3.
- `AGENTS.md`: multi-agent workflow and Git/PR workflow sections.
- `.github/pull_request_template.md`: PR evidence and docs checklist.
- `.github/copilot-instructions.md`: Copilot review context and focus.
