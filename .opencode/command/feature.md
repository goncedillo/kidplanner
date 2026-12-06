---
description: Run the multi-agent feature pipeline for a spec (planner → coder → reviewer → qa → draft PR).
agent: orchestrator
---

Run the feature pipeline for spec `$ARGUMENTS`.

1. Parse the spec id (`NNN`) and the flags: `--auto`, `--max-iterations=N` (default 2),
   `--gate-every=N` (default 3), `--budget-minutes=N` (default 60).
2. Load the `feature-pipeline` skill, read `.agents/skills/sdd-workflow/SKILL.md` and
   follow the pipeline exactly.
3. Run preflight, then the stages in order, applying the gates and guardrails.
4. If there is no spec id, ask for it with options and a recommendation.
