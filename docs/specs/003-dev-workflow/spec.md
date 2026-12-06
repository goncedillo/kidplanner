# Spec 003: Multi-agent development workflow

- **Status**: in-progress
- **Date**: 2026-12-06
- **Owner**: Gonzalo Cedillo
- **Requirements**: none (process and tooling change)
- **ADRs**: D-31 (D-32, D-33 and D-34 arrive in PR-2 and PR-3)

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

## Scope

### In scope (PR-1)

- opencode config with an `orchestrator` primary agent and `planner`, `coder`,
  `reviewer`, `qa` and `designer` subagents.
- `/feature` command and `feature-pipeline` skill with stage contracts, gates and
  guardrails.
- Playwright MCP for the QA agent.
- ADR D-31 and the `AGENTS.md` update.
- Optional run state under `.opencode/state/` (gitignored).

### Out of scope (later PRs)

- PR template, Copilot review and branch/PR rules (D-32, PR-2).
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

## Documentation impact

- `requirements.md`: none.
- `domain-model.md`: none.
- `decisions.md`: D-31; D-32, D-33 and D-34 in later PRs.
- `AGENTS.md`: multi-agent workflow section.
