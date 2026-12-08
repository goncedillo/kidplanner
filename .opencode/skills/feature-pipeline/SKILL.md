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
- No PR without the publish gate unless `--auto-pr` (D-33). The coder pushes the branch;
  the orchestrator publishes.
- No CI/review wait unless `--watch-pr` or an explicit user request (D-33).
- Never merge, never force push, never commit secrets.
- Read-only agents (`planner`, `reviewer`, `qa`, `designer`) never edit files.

## Roles

Every agent runs on GitHub Copilot with its own `model:` (D-39): `base` is the cheap default and
`boost` the step up. Switch with `pnpm models:boost <agent>` or `pnpm models:base <agent>`, restart
opencode, and check with `pnpm models:status`.

| Agent        | Mode     | Edits | Responsibility                                                   |
| ------------ | -------- | ----- | ---------------------------------------------------------------- |
| orchestrator | primary  | docs  | gates, publish, optional watch, iterations, budget and run state |
| planner      | subagent | no    | plan and tasks from the spec, ADRs and designs                   |
| designer     | subagent | no    | Stitch to HEROUI component and token mapping                     |
| coder        | subagent | yes   | implementation, tests, branch and commits (no PR)                |
| reviewer     | subagent | no    | spec, `BR-*`, scope and ADR review of the branch/diff            |
| qa           | subagent | no    | Playwright and e2e validation, including regression              |

## Size classification (D-37)

At preflight classify the change and show it in one gate; the user may raise it. When in
doubt, use the higher level.

| Size      | When                                                           | Stages                                                                |
| --------- | -------------------------------------------------------------- | --------------------------------------------------------------------- |
| `docs`    | only docs, prompts or config, no code                          | coder, docs coherence checklist (orchestrator), publish gate          |
| `small`   | up to about 3 files, no business logic                         | coder, reviewer, publish gate (QA only if it touches UI)              |
| `feature` | anything else: business rules, new behaviour, UI flows, schema | planner, (designer), coder, reviewer and qa in parallel, publish gate |

Large specs run in vertical slices: each slice is one coder run that ends with a green commit
(API, UI and tests for that slice together). The coder stops at the end of a slice and returns
`partial` with the remaining task IDs; the orchestrator asks whether to continue (D-38). Do not
restart a finished slice.

Docs coherence checklist (done by the orchestrator in `docs`): referenced IDs exist, ADR
numbers are unique and the index is updated, statuses are consistent, Prettier passes.

## Command and flags

`/feature NNN [--auto] [--auto-pr] [--ready-pr] [--watch-pr] [--max-iterations=N] [--gate-every=N] [--budget-minutes=N]`

- `--auto`: skip stage gates. It does not publish a PR unless `--auto-pr` is also passed
  (it stops at the publish gate), and it does not watch CI unless `--watch-pr` is also
  passed. It also stops every `--gate-every` stages, before destructive actions and when
  the budget is exhausted.
- `--auto-pr`: publish the PR without asking, draft by default.
- `--ready-pr`: publish the PR ready instead of draft.
- `--watch-pr`: after publishing, watch CI and Copilot/CodeRabbit comments and send fixes
  to the coder up to `--max-iterations`.
- `--max-iterations`: per-loop limit, default 2; it also bounds the watch fixes.
- `--gate-every`: forced gate interval in auto, default 3.
- `--budget-minutes`: active-work budget for the run, default 60 (D-40). It counts
  time spent working, not wall-clock: the clock pauses while waiting for a user answer,
  at a gate, between turns and when the session is idle.

## Pipeline

### 0. Preflight

1. Parse the spec id and the flags. If there is no spec id, ask for one.
2. Verify the spec exists. If its status is `draft`, ask whether to approve it.
   Propose the size from the spec (table above) and show it in the same gate.
3. Read `spec.md`, `plan.md`, `tasks.md`, and any design under `docs/designs/NNN-<slug>/`.
   Grep the related IDs and ADRs instead of opening `requirements.md`, `domain-model.md`
   or `decisions.md` whole.
4. If an open `Q-*` blocks the feature, ask one question with options and a
   recommendation.
5. Create or reset `.opencode/state/NNN-<slug>.json`.

### Briefing

Give each subagent a short briefing instead of letting it re-read everything: spec id,
size, relevant IDs, a three-line spec summary, affected files and the base branch.

### 1. Planner

Spawn `planner` with the spec id, the design references and the open questions. The
planner reuses an existing `tasks.md` instead of regenerating it, and returns `plan_md`, `tasks_md`, proposed ADRs, design notes, open questions and
risks.

The orchestrator persists `plan.md` and `tasks.md`. Proposed ADRs are added to
`decisions.md` as `proposed`. Then the gate.

### 2. Designer (conditional)

Run it only when the spec references designs or `docs/designs/NNN-<slug>/` exists. Spawn
`designer` with the screen paths. Persist the mapping into the plan design section or
the PR body. Then the gate.

### 3. Coder

Spawn `coder` with the plan, the tasks, the design notes and the branch name. The coder
implements, writes tests, ticks `tasks.md`, runs the affected checks, commits and pushes
the branch. It does not open a PR; it returns `pr_title`, `pr_body`, `base_branch` and
`head_sha`. Then the gate.

### 4. Reviewer (parallel with QA in `feature`)

The reviewer focuses on spec, `BR-*`, scope and ADRs; code style and quality are left to
CI and CodeRabbit. In `feature`, spawn `reviewer` and `qa` in parallel (both are
read-only). In `small`, allow one correction round. Spawn `reviewer` with the spec id, the branch or diff and the coder's `base_branch`. A PR
is optional; the reviewer works on the local branch/diff against `base_branch` (not
always `main`, for stacked branches) and reads the coder result when no PR exists. If the
verdict is `request-changes`, send the findings to `coder`, then re-review. Count the
`code_review` iterations. When the limit is reached, stop and ask. Then the gate.

### 5. QA (parallel with the reviewer)

Spawn `qa` with the spec id, the branch/diff and the acceptance criteria. A PR is
optional; QA validates the branch locally. If the verdict is `fail`, send the failures to
`coder`, then re-run reviewer and QA. Count the `code_qa` iterations. When the limit is
reached, stop and ask. Then the gate.

Same-commit rule: any new coder commit (review fix, QA fix or watch fix) must be approved
by `reviewer` and pass `qa` on that same commit before the run moves on, within the
iteration limits.

### 6. Publish gate

After QA, ask before publishing. Offer four options:

- Create a draft PR (recommended).
- Create a ready PR.
- Do not create a PR.
- Auto for the rest of this run (draft): publish a draft without asking again.

When the user approves a PR, the orchestrator creates it with `gh pr create` using the
repository template `.github/pull_request_template.md` and the coder's `pr_body` (spec
link, IDs, commands run and results, assumptions, risks and docs updated), passing
`--base <base_branch>` so stacked branches target their parent. The run state summary is
written in the PR description. Draft by
default; ready only if the user chose ready. Record `prNumber` and `prUrl` in run state.
`--auto-pr` skips the question and publishes a draft; `--ready-pr` makes it ready. This is
a forced gate in auto unless `--auto-pr` was passed. The default handoff reports the PR
URL and stops; it does not wait for CI or reviews.

### 7. Watch (optional)

Run only with `--watch-pr` or an explicit user request after handoff. Watch CI and the
Copilot/CodeRabbit comments on the PR. On failures, send focused fixes to `coder`, push to
the same branch, then apply the same-commit rule (reviewer and QA on the new commit)
before re-checking CI and comments. Count the `pr_watch` iterations, maximum
`--max-iterations`. Stop and report when any of these happens: CI is green and no
unresolved review threads remain; the limit is reached; or a draft PR gets no AI review
(Copilot and CodeRabbit do not review drafts), in which case report CI only and do not
wait for comments. Never merge and never force push.

## Gate protocol

Default gates (D-37): after the plan (`feature` only) and the publish gate. Add a gate
when a reviewer returns `request-changes`, a blocking question appears, or the user asks
for gates after every stage (`--gate-every`). In gated mode, when a stage gate applies:

1. Show the result in three to six bullets: verdict, changes, risks and assumptions, next
   stage.
2. Ask one question with four options:
   - `Advance` to the next stage.
   - `Auto the rest` for the remaining stages.
   - `Repeat with changes` for the current stage.
   - `Stop` and report.

The publish gate has its own four options: create a draft PR (recommended), create a ready
PR, do not create a PR, or auto for this run (draft).

In auto mode, skip the question unless it is a forced gate.

## Forced gates in auto

Stop and ask when:

- The pipeline reaches the publish gate (unless `--auto-pr`).
- The pipeline reaches `--gate-every` stages.
- A loop reaches `--max-iterations`.
- A watch failure persists after the allowed iterations.
- The budget is exhausted.
- An action is destructive (force push, data migration, deleting files or resources).
- A gap is blocking.
- CI or Copilot/CodeRabbit still fails after the allowed watch iterations.

## Guardrails

- Track iterations per loop: `clarify`, `plan`, `code_review`, `code_qa`, `pr_watch`.
- Track the budget as active work (D-40): accumulate `budget.activeMs` at the end of each
  stage, fix loop and tool batch. Pause it while waiting for a user answer, at a gate,
  between turns and while idle. Do not infer active time from wall-clock; if a run predates
  the tracking, record what is measured and mark the rest as unmeasured.
- Never block silently. When information is missing, ask one question with options and a
  recommendation. In auto, a non-blocking gap becomes an assumption in the run state and
  the PR; a blocking gap stops the run.
- If the coder touches files outside the approved spec, ask the reviewer to flag scope
  drift and surface it at the gate.
- Keep the run state in `.opencode/state/NNN-<slug>.json` and mirror it in the PR body.
- Do not wait for CI or reviews unless `--watch-pr` or the user asks.

## Metrics (D-37)

Each entry in `stages` records `startedAt`, `endedAt`, `model` and `iterations`. The run state
also keeps `subagentRuns` (count), `retries`, `boosts` and `partials`. At close, report the
elapsed time per stage, the slowest stage and these counters so models, steps and sizes can be
tuned with data.

## Run state

```json
{
  "spec": "NNN-<slug>",
  "startedAt": "ISO-8601",
  "mode": "gated",
  "branch": "feat/NNN-<slug>",
  "baseBranch": "main",
  "flags": {
    "maxIterations": 2,
    "gateEvery": 3,
    "budgetMinutes": 60,
    "autoPr": false,
    "readyPr": false,
    "watchPr": false
  },
  "stage": "planner",
  "iterations": {
    "clarify": 0,
    "plan": 0,
    "code_review": 0,
    "code_qa": 0,
    "pr_watch": 0
  },
  "size": "feature",
  "subagentRuns": 0,
  "retries": 0,
  "partials": 0,
  "budget": {
    "limitMinutes": 60,
    "activeMs": 0,
    "unmeasured": []
  },
  "stages": [
    {
      "name": "planner",
      "status": "ready",
      "startedAt": "ISO-8601",
      "endedAt": "ISO-8601",
      "model": "provider/model",
      "iterations": 0
    }
  ],
  "publishMode": "draft",
  "watchEnabled": false,
  "prNumber": null,
  "prUrl": null,
  "agentFailures": [],
  "assumptions": [],
  "openQuestions": []
}
```

## Git and PR conventions

- Branches: `feat/NNN-<slug>`, `fix/NNN-<slug>`, `chore/NNN-<slug>`, `docs/<slug>`.
- Commits: conventional commits (`feat:`, `fix:`, `docs:`, `chore:`).
- The PR is opened by the orchestrator after the publish gate, draft by default
  (`--ready-pr` for ready). The body includes the spec link, the IDs, the commands run and
  their results, the assumptions, the risks and the docs updated.
- Do not wait for CI or reviews by default; the human owns the PR after handoff.
  `--watch-pr` opts into CI and Copilot/CodeRabbit monitoring.
- Stacked PRs: branch from the parent while it is open. When the parent merges, merge it
  into the child with a merge commit; if the parent was squashed, merge `main` into the
  child or rebase before retargeting and merging.
- Retargeting to `main` does not trigger Copilot by itself; push a commit or request
  Copilot review again after retargeting.
- Trivial fixes may skip a spec per D-30; the template spec line may read
  `not applicable: trivial fix (D-30)`.
- No auto-merge. A human marks the PR ready and merges.

## Agent failures (D-38)

Save the run state before spawning each subagent. Treat any of these as a failure: a quota,
usage-limit or rate-limit error; a `cancelled`, timeout or provider error; a reply without
a `## Result` section. Never wait, never retry silently and never accept an empty reply as
success. Ask one question with these options: retry now; step that agent up to `boost` for a
quality failure (`pnpm models:boost <agent>`, then restart opencode); stop until the monthly
credits renew. A credits-exhausted error is a stop, not a retry. Record `{stage, agent, model,
reason, at}` in `agentFailures` in the run state. When the failing model is the orchestrator's
own, it cannot ask: the user switches it manually (`pnpm models:boost orchestrator`) and restarts.

## Boost gate (D-38)

Never raise an agent to `boost` on your own. Ask with `question` when one of these happens:

- The coder exhausts `--max-iterations` without passing tests or the reviewer.
- The reviewer requests changes twice on the same problem.
- The coder returns `partial` after exhausting its steps.
- An agent declares the task beyond its capacity.

Options: retry on the same model with a corrected briefing; boost that agent (`pnpm models:boost
<agent>`, then restart opencode); stop and save state. Without an answer the run stays stopped.
Record each boost in the run state (`boosts`: agent, reason, at). An agent already boosted in
this run is not offered boost again: stop and review the spec.

## Resume run

After a restart or a stop, read `.opencode/state/NNN-<slug>.json`, return to the recorded
stage and continue; do not rerun finished stages or recreate the PR.

## Resume watch

If the user asks to watch the PR after handoff:

1. Read `.opencode/state/NNN-<slug>.json`; if it is missing, ask for the branch or PR.
2. Verify the PR is still open and belongs to the recorded branch.
3. Run the Watch stage directly; do not recreate the PR and do not rerun the pipeline.

## Handoff template

The orchestrator passes each subagent a prompt with:

- Role and spec id.
- Paths to read (spec, plan, tasks, designs) and the exact IDs to grep (FR/BR/NFR/D/Q), not whole docs.
- Only the files the stage needs; no directory listings or repo-wide exploration unless blocked.
- The previous stage result.
- The constraints and the guardrails for this stage.
- The instruction to return the `## Result` section defined in the agent file.

## Definition of done

- All tasks in `tasks.md` are checked.
- The reviewer approves and QA passes.
- The PR is conditional: if the publish gate approved a PR, it exists; otherwise the branch
  is pushed and the PR body is ready for a later publish.
- CI and reviews are human-owned unless `--watch-pr` was used.
- The affected docs are updated in the same change.
- The spec stays `in-progress` until the PR is merged and verified.

## Anti-patterns

- A subagent prompting the user instead of returning a result.
- Opening a PR without the publish gate unless `--auto-pr`.
- Waiting for CI or reviews without `--watch-pr` or an explicit user request.
- Skipping gates in gated mode.
- Looping past `--max-iterations` without asking.
- The reviewer, QA, planner or designer editing code.
- Inventing requirements or IDs in a spec.
- Merging, force pushing or committing secrets.
