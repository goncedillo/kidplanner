---
name: feature-pipeline
description: Runs the kidplanner multi-agent feature pipeline (planner, coder, reviewer, qa, designer) with human gates and guardrails. Use when the user runs /feature, asks to implement a spec end to end, or mentions the multi-agent workflow.
---

# Feature pipeline

This skill is the protocol for the `/feature NNN` command and the `orchestrator` agent.
The rules live in `AGENTS.md` and D-31; this skill is the step-by-step procedure.

## Non-negotiables

- Only the orchestrator talks to the user, through the `question` tool.
- Subagents return a structured `## Result` section; they never prompt the user.
- Every feature has a spec in `docs/specs/NNN-<slug>/` (D-30) and references
  `FR-*` / `BR-*` / `NFR-*` / `Q-*`; never invent IDs.
- Never merge, never force push, never commit secrets.
- Read-only agents (`planner`, `reviewer`, `qa`, `designer`) never edit files.

## Roles

| Agent        | Mode     | Edits | Responsibility                                      |
| ------------ | -------- | ----- | --------------------------------------------------- |
| orchestrator | primary  | docs  | gates, iterations, budget, run state and PR body    |
| planner      | subagent | no    | plan and tasks from the spec, ADRs and designs      |
| designer     | subagent | no    | Stitch to HEROUI component and token mapping        |
| coder        | subagent | yes   | implementation, tests, branch, commits and draft PR |
| reviewer     | subagent | no    | PR-style review against requirements and quality    |
| qa           | subagent | no    | Playwright and e2e validation, including regression |

## Command and flags

`/feature NNN [--auto] [--max-iterations=N] [--gate-every=N] [--budget-minutes=N]`

- `--auto`: skip gates, but stop at a draft PR, every `--gate-every` stages, before
  destructive actions and when the budget is exhausted.
- `--max-iterations`: per-loop limit, default 2.
- `--gate-every`: forced gate interval in auto, default 3.
- `--budget-minutes`: time budget for the run, default 60.

## Pipeline

### 0. Preflight

1. Parse the spec id and the flags. If there is no spec id, ask for one.
2. Verify the spec exists. If its status is `draft`, ask whether to approve it.
3. Read `spec.md`, `plan.md`, `tasks.md`, the related IDs and ADRs, and any design under
   `docs/designs/NNN-<slug>/`.
4. If an open `Q-*` blocks the feature, ask one question with options and a
   recommendation.
5. Create or reset `.opencode/state/NNN-<slug>.json`.

### 1. Planner

Spawn `planner` with the spec id, the design references and the open questions. The
planner returns `plan_md`, `tasks_md`, proposed ADRs, design notes, open questions and
risks.

The orchestrator persists `plan.md` and `tasks.md`. Proposed ADRs are added to
`decisions.md` as `proposed`. Then the gate.

### 2. Designer (conditional)

Run it only when the spec references designs or `docs/designs/NNN-<slug>/` exists. Spawn
`designer` with the screen paths. Persist the mapping into the plan design section or
the PR body. Then the gate.

### 3. Coder

Spawn `coder` with the plan, the tasks, the design notes and the branch name. The coder
implements, writes tests, ticks `tasks.md`, commits, pushes and opens a draft PR. Then
the gate.

### 4. Reviewer

Spawn `reviewer` with the spec id and the PR number or branch. If the verdict is
`request-changes`, send the findings to `coder`, then re-review. Count the
`code_review` iterations. When the limit is reached, stop and ask. Then the gate.

### 5. QA

Spawn `qa` with the spec id, the PR and the acceptance criteria. If the verdict is
`fail`, send the failures to `coder`, then re-run QA. Count the `code_qa` iterations.
When the limit is reached, stop and ask. Then the gate.

### 6. PR and Copilot

The coder already opened a draft PR. The orchestrator writes the run summary into the PR
description. From PR-2, wait for CI and the Copilot review, send the comments to `coder`
and re-check. Count the `copilot` iterations, maximum 2. In auto mode the pipeline stops
at the draft PR; it never marks it ready or merges.

## Gate protocol

In gated mode, after every stage:

1. Show the result in three to six bullets: verdict, changes, risks and assumptions, next
   stage.
2. Ask one question with four options:
   - `Advance` to the next stage.
   - `Auto the rest` for the remaining stages.
   - `Repeat with changes` for the current stage.
   - `Stop` and report.

In auto mode, skip the question unless it is a forced gate.

## Forced gates in auto

Stop and ask when:

- The pipeline reaches `--gate-every` stages.
- A loop reaches `--max-iterations`.
- The budget is exhausted.
- An action is destructive (force push, data migration, deleting files or resources).
- A gap is blocking.
- CI or Copilot still fails after the allowed iterations.

## Guardrails

- Track iterations per loop: `clarify`, `plan`, `code_review`, `code_qa`, `copilot`.
- Never block silently. When information is missing, ask one question with options and a
  recommendation. In auto, a non-blocking gap becomes an assumption in the run state and
  the PR; a blocking gap stops the run.
- If the coder touches files outside the approved spec, ask the reviewer to flag scope
  drift and surface it at the gate.
- Keep the run state in `.opencode/state/NNN-<slug>.json` and mirror it in the PR body.

## Run state

```json
{
  "spec": "NNN-<slug>",
  "startedAt": "ISO-8601",
  "mode": "gated",
  "flags": { "maxIterations": 2, "gateEvery": 3, "budgetMinutes": 60 },
  "stage": "planner",
  "iterations": {
    "clarify": 0,
    "plan": 0,
    "code_review": 0,
    "code_qa": 0,
    "copilot": 0
  },
  "stages": [{ "name": "planner", "status": "ready", "at": "ISO-8601" }],
  "assumptions": [],
  "openQuestions": [],
  "prUrl": null
}
```

## Git and PR conventions

- Branches: `feat/NNN-<slug>`, `fix/NNN-<slug>`, `chore/NNN-<slug>`, `docs/<slug>`.
- Commits: conventional commits (`feat:`, `fix:`, `docs:`, `chore:`).
- PR: draft first. The body includes the spec link, the IDs, the commands run and their
  results, the assumptions, the risks and the docs updated.
- CI must be green before the PR is marked ready. From PR-2, Copilot is requested as a
  reviewer and its comments are addressed.
- No auto-merge. A human marks the PR ready and merges.

## Handoff template

The orchestrator passes each subagent a prompt with:

- Role and spec id.
- Paths to read (spec, plan, tasks, requirements, ADRs, designs).
- The previous stage result.
- The constraints and the guardrails for this stage.
- The instruction to return the `## Result` section defined in the agent file.

## Definition of done

- All tasks in `tasks.md` are checked.
- The reviewer approves, QA passes, CI is green and Copilot is satisfied (from PR-2).
- The affected docs are updated in the same change.
- A draft PR exists with the run summary.
- The spec stays `in-progress` until the PR is merged and verified.

## Anti-patterns

- A subagent prompting the user instead of returning a result.
- Skipping gates in gated mode.
- Looping past `--max-iterations` without asking.
- The reviewer, QA, planner or designer editing code.
- Inventing requirements or IDs in a spec.
- Merging, force pushing or committing secrets.
