---
description: Run the multi-agent feature pipeline for a spec (planner → coder → reviewer → qa → publish gate → optional watch).
agent: orchestrator
---

Run the feature pipeline for spec `$ARGUMENTS`.

1. Parse the spec id (`NNN`) and the flags: `--auto`, `--auto-pr`, `--ready-pr`,
   `--watch-pr`, `--max-iterations=N` (default 2), `--gate-every=N` (default 3),
   `--budget-minutes=N` (default 60).
2. Load the `feature-pipeline` skill, read `.agents/skills/sdd-workflow/SKILL.md` and
   follow the pipeline exactly.
3. Run preflight, then the stages in order, applying the gates and guardrails.
4. Stop at the publish gate. `--auto` does not publish unless `--auto-pr` is passed (it stops at the publish gate)
   and does not watch unless `--watch-pr` is passed. `--auto-pr` publishes without asking (draft by default),
   `--ready-pr` publishes ready, and `--watch-pr` watches CI and AI reviews after
   publishing.
5. On a quota, rate-limit, cancelled, timeout or empty-result failure of a subagent,
   follow the skill's agent-failure rule (ask, do not wait). Resume from `.opencode/state/` after a restart.
6. If there is no spec id, ask for it with options and a recommendation.
