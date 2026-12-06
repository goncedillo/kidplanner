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

## PR-2: Git, PRs and Copilot (D-32)

- [x] T08 Add the PR template and `copilot-instructions.md` (D-32)
- [x] T09 Document branch/PR rules, CI gates and no auto-merge (D-32)
- [x] T10 Add Copilot review to the branch ruleset (D-32)
- [x] T10a Update the spec, plan, tasks and specs index for D-32 (D-32)

## PR-3: Board and Stitch intake (D-33, D-34, pending)

- [ ] T11 Add `/sync-board` and the GitHub Issues + Project mirror (D-33)
- [ ] T12 Add `docs/designs/README.md` and the Design section in the spec template
      (D-34)
- [ ] T13 Expand the `designer` agent for the Stitch intake (D-34)

## Verification

- [x] `opencode.json` parses as JSON
- [ ] `/feature` smoke test shows gates between stages (after restart)
- [ ] Read-only agents cannot edit files (after restart)
- [x] `pnpm exec prettier --check` passes on the touched files
- [x] Docs updated and listed in the PR
- [x] The `PRs` ruleset applies to `main` with Copilot review and the CI check (D-32)
- [ ] Copilot actually reviews a ready PR (not verified: the request was accepted but no
      review started; check Copilot code review access and AI credits for the personal
      account)
