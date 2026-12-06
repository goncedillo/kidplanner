# Plan 003: Multi-agent development workflow

- **Spec**: [spec.md](./spec.md)
- **Status**: in-progress
- **ADRs**: D-31, D-32

## Technical approach

Use opencode native agents: one primary `orchestrator` and subagents invoked with the
`task` tool. The detailed protocol lives in `.opencode/skills/feature-pipeline/SKILL.md`
so the orchestrator prompt stays short and the guardrails have a single source of truth.
Each subagent returns a structured result; only the orchestrator talks to the user
through the `question` tool. Permissions enforce read-only versus editing roles.
Playwright MCP gives QA a real browser, and `pnpm nx e2e` covers the automated suite.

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

| Stage  | Agent    | Edits | Reads                             | Returns                                            |
| ------ | -------- | ----- | --------------------------------- | -------------------------------------------------- |
| Plan   | planner  | no    | spec, requirements, ADRs, designs | `PLAN_MD`, `TASKS_MD`, open questions, risks       |
| Code   | coder    | yes   | plan, tasks, style, designs       | branch, commits, files, checks, PR URL, deviations |
| Review | reviewer | no    | diff, spec, rules, CI             | verdict, findings with severity and rule IDs       |
| QA     | qa       | no    | spec, acceptance criteria, PR     | verdict, scenarios, evidence, regressions          |
| Design | designer | no    | design exports, HEROUI/DESIGN     | component/token mapping, checklist, questions      |

## Guardrails

- Maximum iterations per loop: `--max-iterations`, default 2.
- `--auto` ends at a draft PR; forced gates every `--gate-every` stages (default 3) and
  before destructive actions.
- Time/token budget per run: `--budget-minutes`; stop and report when exhausted.
- Non-blocking missing answer: record the assumption and continue in auto. Blocking
  missing answer: stop and ask.
- Never merge, never force push, never commit secrets; no changes outside the approved
  spec without flagging scope drift.

## PR-2 technical approach (D-32)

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

## Testing plan

- Validate `opencode.json` parses as JSON.
- Restart opencode and confirm the config loads without `ConfigInvalidError`.
- Manual smoke: run `/feature` on a dry spec and verify stage handoffs and gates.
- Verify read-only agents cannot edit files.
- Inspect the effective rules on `main` with
  `gh api repos/<owner>/<repo>/rules/branches/main`.
- Confirm the ruleset includes `copilot_code_review` and the CI check (D-32).
- `pnpm format:check` on the touched files.

## Risks and open questions

- Prompt drift; mitigated by keeping the protocol in one skill.
- Model cost; mitigated by iteration and budget limits.
- Copilot review is configured in PR-2, so PR-1 is reviewed by humans only.
- Playwright MCP downloads on first use; may need a warm-up run.
- Copilot review needs Copilot access and AI credits; if unavailable, that rule is inert
  and the remaining gates still apply.
- Stacked PRs branch from the parent branch, so the `main` ruleset and Copilot review do
  not apply until the PR is retargeted after the parent merges.

## Rollout

PR-1 (D-31) and PR-2 (D-32) are stacked: merge PR-1, retarget PR-2 to `main`, restart
opencode and smoke test `/feature`. Then deliver PR-3 (board + Stitch intake).
