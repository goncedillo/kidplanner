# Plan 003: Multi-agent development workflow

- **Spec**: [spec.md](./spec.md)
- **Status**: in-progress
- **ADRs**: D-31, D-32, D-33

## Technical approach

Use opencode native agents: one primary `orchestrator` and subagents invoked with the
`task` tool. The detailed protocol lives in `.opencode/skills/feature-pipeline/SKILL.md`
so the orchestrator prompt stays short and the guardrails have a single source of truth.
Each subagent returns a structured result; only the orchestrator talks to the user
through the `question` tool. Permissions enforce read-only versus editing roles.
Playwright MCP gives QA a real browser, and `pnpm nx e2e` covers the automated suite.

Implementation and publication are separate (D-33). The coder pushes the branch and
returns the PR body; the reviewer and QA work on the branch/diff. After QA the
orchestrator runs a publish gate (draft, ready, no PR, auto this run) and creates the PR
only when approved. CI and reviews are human-owned by default; `--watch-pr` opts into
watching them, and a later chat request can resume the watch from run state.

## Affected projects

Tooling only; no application code changes.

- `apps/api` and `apps/web`: none.
- `libs/`: none.
- New: `opencode.json`, `.opencode/`, `.github/pull_request_template.md`,
  `.github/copilot-instructions.md`.

## Files

- `opencode.json`: permissions, Playwright MCP.
- `.opencode/agent/orchestrator.md`, `planner.md`, `coder.md`, `reviewer.md`, `qa.md`,
  `designer.md`.
- `.opencode/command/feature.md`: `/feature NNN [flags]`.
- `.opencode/skills/feature-pipeline/SKILL.md`: pipeline, contracts and guardrails.
- `.github/pull_request_template.md`: PR summary, evidence, docs and checklist.
- `.github/copilot-instructions.md`: Copilot context, sources of truth and review focus.
- `docs/specs/003-dev-workflow/`: this spec.
- `docs/decisions.md`, `docs/specs/README.md`, `AGENTS.md`, `.gitignore`.

## Stage contracts

| Stage   | Agent        | Edits | Reads                             | Returns                                                              |
| ------- | ------------ | ----- | --------------------------------- | -------------------------------------------------------------------- |
| Plan    | planner      | no    | spec, requirements, ADRs, designs | `PLAN_MD`, `TASKS_MD`, open questions, risks                         |
| Code    | coder        | yes   | plan, tasks, style, designs       | branch, base, head SHA, commits, files, checks, `pr_title`/`pr_body` |
| Review  | reviewer     | no    | branch/diff, spec, rules, CI      | verdict, findings with severity and rule IDs                         |
| QA      | qa           | no    | branch/diff, acceptance criteria  | verdict, scenarios, evidence, regressions                            |
| Design  | designer     | no    | design exports, HEROUI/DESIGN     | component/token mapping, checklist, questions                        |
| Publish | orchestrator | docs  | coder result, template            | PR number/URL, publish mode                                          |
| Watch   | orchestrator | docs  | PR, CI, AI reviews, run state     | CI/review status, fixes sent to coder                                |

## Guardrails

- Maximum iterations per loop: `--max-iterations`, default 2; it also bounds watch fixes.
- `--auto` stops at the publish gate unless `--auto-pr`; forced gates every `--gate-every`
  stages (default 3) and before destructive actions.
- `--auto-pr` publishes without asking (draft by default); `--ready-pr` publishes ready.
- `--watch-pr` watches CI and reviews after publishing; no CI wait by default.
- Time/token budget per run: `--budget-minutes`; stop and report when exhausted.
- Non-blocking missing answer: record the assumption and continue in auto. Blocking
  missing answer: stop and ask.
- Never merge, never force push, never commit secrets; no changes outside the approved
  spec without flagging scope drift.

## PR-2 technical approach (D-32, D-33)

- Add `.github/pull_request_template.md` with spec, IDs, evidence, docs, risks and
  rollback.
- Add `.github/copilot-instructions.md` with project context, sources of truth,
  conventions and review focus.
- Configure the repository ruleset `PRs` for `~DEFAULT_BRANCH`: deletion and
  non-fast-forward blocked, Copilot review on push (not drafts), the CI check
  `Lint, test, build y e2e (affected)` required, resolved threads and `0` required human
  approvals while the repository has a solo maintainer.
- Document branch naming, conventional commits, draft PRs, no auto-merge and no force
  push in `AGENTS.md` and D-32.
- Add D-33: the coder pushes without opening a PR; reviewer/QA work on the branch/diff; the
  orchestrator runs the publish gate and creates the PR (draft by default) with the
  template and the coder's `pr_body`; it records `prNumber` and `prUrl`.
- Add the flags `--auto-pr`, `--ready-pr` and `--watch-pr`, and make `--auto` stop at the
  publish gate and never watch.
- Implement the optional watch and resume from `.opencode/state/<slug>.json` without
  recreating the PR.
- Fix the PR-2 CodeRabbit findings: stacked/squash merge rule, the trivial-fix spec
  exception and the retarget/Copilot note.

## Testing plan

- Validate `opencode.json` parses as JSON.
- Restart opencode and confirm the config loads without `ConfigInvalidError`.
- Manual smoke: run `/feature` on a dry spec and verify stage handoffs and gates.
- Verify no PR exists before the publish gate.
- Verify `--auto-pr` publishes a draft without asking and `--ready-pr` publishes ready.
- Verify `--watch-pr` watches CI/reviews and `--max-iterations` bounds the fixes.
- Verify a post-handoff chat request resumes the watch from run state without recreating
  the PR.
- Verify the CodeRabbit threads are resolved (stacked/squash, trivial-fix spec,
  retarget/Copilot).
- Verify read-only agents cannot edit files.
- Inspect the effective rules on `main` with
  `gh api repos/<owner>/<repo>/rules/branches/main`.
- Confirm the ruleset includes `copilot_code_review` and the CI check (D-32).
- `pnpm format:check` on the touched files.

## Risks and open questions

- Prompt drift; mitigated by keeping the protocol in one skill.
- Model cost; mitigated by iteration and budget limits.
- `--auto` behaviour changes: it no longer publishes or watches; recorded in D-33 to avoid
  surprise.
- Reviewer and QA run without a PR; their prompts must not require one.
- PR #2 can be blocked by unresolved CodeRabbit threads; they are addressed in this change.
- Copilot review needs Copilot access and AI credits; if unavailable, that rule is inert
  and the remaining gates still apply.
- Stacked PRs branch from the parent branch, so the `main` ruleset and Copilot review do
  not apply until the PR is retargeted after the parent merges.

## Rollout

PR-1 (D-31) and PR-2 (D-32, D-33) are stacked: merge PR-1, then merge the parent into the
child with a merge commit (or merge `main` into the child if the parent was squashed; do not rebase a pushed child), retarget PR-2
to `main`, push a commit or request Copilot review again, restart opencode and smoke test
`/feature`. The board and Stitch intake scope is tracked separately in
[Spec 004](../004-board-stitch-intake/spec.md) (D-34 and D-35).
