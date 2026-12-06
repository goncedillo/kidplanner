---
name: sdd-workflow
description: Runs the project's lightweight spec-driven development workflow. Use when planning, specifying, implementing, verifying or closing a feature, when the user mentions SDD, spec, plan, tasks or acceptance criteria, or when a change affects requirements, business rules, the domain model or an ADR.
---

# Spec-driven development (SDD) workflow

Use this skill for any feature work in this repository. The rules live in `AGENTS.md`; this skill is the step-by-step procedure.

## Non-negotiables

- Every feature starts as a spec in `docs/specs/NNN-<slug>/` before code.
- `docs/requirements.md` is the source of truth for `FR-*`, `BR-*`, `NFR-*` and `Q-*`. Specs reference IDs; they never duplicate or invent them.
- Technical choices go to `docs/decisions.md` as an ADR (`D-*`), not only in `plan.md`.
- Resolve the related `Q-*` before coding. Ask one question at a time, with options and a recommendation. Record the answer in `requirements.md`.
- UI strings are Spanish and live in i18n files. Docs, code and commits are English.
- At close, update the affected docs and list them.

## Phases

### 1. Specify

1. Read the related `FR-*` / `BR-*` / `NFR-*` / `Q-*`, the domain model and the ADRs.
2. Pick the next free number NNN and create `docs/specs/NNN-<slug>/`.
3. Copy `docs/specs/_template/spec.md`, `plan.md` and `tasks.md`.
4. Fill `spec.md`: problem, objective, user stories, scope, acceptance criteria (`Given/When/Then`) and documentation impact. Status: `draft`.
5. Add the spec to the index in `docs/specs/README.md`.

### 2. Clarify

1. List the open `Q-*` that block the feature.
2. Ask one at a time, with options and a recommendation.
3. Write each answer in `docs/requirements.md` (date, answer, rationale, impact) and update the affected rule or entity in the same change.

### 3. Plan

1. Fill `plan.md`: approach, affected Nx projects, domain changes, API, data and migrations, frontend, testing, risks and rollout.
2. If a new technical choice is needed, add an ADR to `docs/decisions.md` and update its index.
3. Set the spec status to `approved` once the user accepts it.

### 4. Tasks

1. Break the plan into an ordered checklist in `tasks.md`, each task referencing the IDs it implements.
2. Keep tasks small enough to verify independently.

### 5. Implement

1. Set the spec status to `in-progress`.
2. Execute tasks in order and tick them off.
3. Reference `FR-*` / `BR-*` / `NFR-*` in code and tests when they implement a rule.
4. Follow existing patterns and libraries; check `package.json` before adding a dependency.

### 6. Verify

Run the affected targets through Nx:

```bash
pnpm nx affected -t lint
pnpm nx affected -t test
pnpm nx affected -t build
pnpm nx affected -t e2e
```

Tests: Playwright e2e for UI flows, Jest only for utilities and pure logic, unit and integration tests for the API.

### 7. Close

1. Set the spec status to `done` (or `superseded by NNN-<slug>`).
2. Update `requirements.md`, `domain-model.md` and `decisions.md` if the change touched them.
3. Update the index in `docs/specs/README.md`.
4. List the updated docs in the final response.

## Status values

- `draft`: being written, not ready to implement.
- `approved`: reviewed and accepted.
- `in-progress`: tasks are being executed.
- `done`: implemented, verified and docs updated.
- `superseded by NNN-<slug>`: replaced. Keep the folder; never delete it.

## Pitfalls

- Duplicating requirements in a spec instead of referencing IDs.
- Coding before the related `Q-*` is answered.
- A technical choice left only in `plan.md` without an ADR.
- Forgetting to update the specs index.
- Hard-coded Spanish strings in components instead of i18n keys.
