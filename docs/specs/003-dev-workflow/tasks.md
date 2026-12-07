# Tasks 003: Multi-agent development workflow

- **Spec**: [spec.md](./spec.md)
- **Plan**: [plan.md](./plan.md)

Ordered checklist. Each task references what it implements.

## PR-1: Workflow foundation (D-31)

- [x] T01 Create the meta-spec and add it to the specs index (D-31)
- [x] T02 Add ADR D-31 to `docs/decisions.md` (D-31)
- [x] T03 Add the multi-agent section to `AGENTS.md` (D-31)
- [x] T04 Create `opencode.json` with permissions and the Playwright MCP (D-31)
- [x] T05 Create the `orchestrator`, `planner`, `coder`, `reviewer`, `qa` and `designer`
      agents (D-31)
- [x] T06 Create the `/feature` command and the `feature-pipeline` skill (D-31)
- [x] T07 Ignore `.opencode/state/` in `.gitignore` (D-31)

## PR-2: Git, PRs and Copilot (D-32, D-33)

- [x] T08 Add the PR template and `copilot-instructions.md` (D-32)
- [x] T09 Document branch/PR rules, CI gates and no auto-merge (D-32)
- [x] T10 Add Copilot review to the branch ruleset (D-32)
- [x] T10a Update the spec, plan, tasks and specs index for D-32 (D-32)
- [x] T10b Add D-33 and update the ADR index and numbering (D-33)
- [x] T10c Add the publish gate, `--auto-pr`, `--ready-pr`, `--watch-pr` and resume to the
      command, skill and agents (D-33)
- [x] T10d Update coder, reviewer and QA for push-without-PR and branch/diff review (D-33)
- [x] T10e Fix the three CodeRabbit findings: stacked/squash, trivial-fix spec,
      retarget/Copilot (D-32, D-33)

## Per-agent models (D-36)

- [x] T10f Assign a model per agent and add the `free`/`copilot` switch script (D-36)

## Pipeline efficiency (D-37)

- [x] T10g Sized runs (`docs`/`small`/`feature`), default gates, briefing, parallel review and QA (D-37)
- [x] T10h Read-only permissions with safeguards in all agents, plus the consistency test (D-37)
- [x] T10i Coder `steps` 50 with `partial`, per-stage metrics (D-37)
- [x] T10k Quota-failure rule, per-agent model switch and Copilot orchestrator (D-38)
- [x] T10m Copilot-only agents with `base`/`boost` profiles and the cost map (D-39; supersedes D-36 profiles)
- [x] T10n Ask before any boost, on quality triggers, with `boosts` in the run state (D-38)
- [x] T10l Treat cancelled/timeout/empty results as agent failures and save state before each subagent (D-38)
- [x] T10j Restart opencode and time a real `docs` run against the metrics (measured: see run state .opencode/state/003-dev-workflow.json, stages timings)

## Verification

- [x] `opencode.json` parses as JSON
- [ ] `/feature` smoke test shows gates between stages (after restart)
- [ ] No PR exists before the publish gate
- [ ] `--auto-pr` publishes a draft without asking; `--ready-pr` publishes ready
- [ ] `--watch-pr` watches CI and reviews; `--max-iterations` bounds the fixes
- [ ] A post-handoff chat request resumes the watch from run state without recreating the
      PR
- [ ] The three CodeRabbit threads are resolved (stacked/squash, trivial-fix spec,
      retarget/Copilot)
- [ ] Read-only agents cannot edit files (after restart)
- [x] `pnpm exec prettier --check` passes on the touched files
- [x] Docs updated and listed in the PR
- [x] The `PRs` ruleset applies to `main` with Copilot review and the CI check (D-32)
- [ ] Copilot actually reviews a ready PR (not verified: the request was accepted but no
      review started; check Copilot code review access and AI credits for the personal
      account)

## Follow-up after close

- [x] T10j Restart opencode and time a real `docs` run against the metrics (measured: see run state .opencode/state/003-dev-workflow.json, stages timings)
- [ ] `/feature` smoke test shows gates between stages (after restart)
- [ ] No PR exists before the publish gate
- [ ] `--auto-pr` publishes a draft without asking; `--ready-pr` publishes ready
- [ ] `--watch-pr` watches CI and reviews; `--max-iterations` bounds the fixes
- [ ] A post-handoff chat request resumes the watch from run state without recreating the
      PR
- [ ] The three CodeRabbit threads are resolved (stacked/squash, trivial-fix spec,
      retarget/Copilot)
- [ ] Read-only agents cannot edit files (after restart)
- [ ] Copilot actually reviews a ready PR (not verified: the request was accepted but no
      review started; check Copilot code review access and AI credits for the personal
      account)
