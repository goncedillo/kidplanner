# Handoff

Working state for the next session. Overwrite it at the end of each run. One page at most. It is not a requirement and not a decision: those live in `requirements.md`, `decisions.md` and the specs.

Last updated: 2027-01-01.

## Merged

- 005 groups slice 1 (PR #47) and raw-pg refactor (PR #48).
- 006 children slices 1 and 2 (PRs #50, #51).
- 007 tasks slice 1 (PR #53), API and web.

## In progress

- `chore/tasks-assignment-rename` (D-55): rename draft to period-less `task_assignment`.
- `docs/d55-period-less-assignments`: D-55 and D-53 superseded; this file.
- `docs/single-vs-multi-agent-study`: study 001 and slice records. Needs the measurement rule below applied to 005 B and 006 s2.

## Next step

1. Review and QA the rename on its final head. Then merge it.
2. Update the study records for 006 s2 to the rule below.
3. Spec 006 stays `in-progress` until spec 009 revokes child sessions (BR-06).

## Open decisions

- D-54: routine orchestrator permissions. Applied locally by the owner; still `proposed`.
- D-55: period-less assignments. `proposed` until the rename is merged.
- Study 001: stays `proposed` until six slices per configuration (current: multi 3, single 2).

## Working rules learned

- Review the final commit, not memory. A reviewer once read an old copy of `requirements.md`.
- Narrow runs finish; broad runs run out of steps. Split by API and web, and by closing pass.
- A provider quota stops the run with no work lost. Stop and ask; do not retry.
- Name sessions by feature and slice, so exports can be grouped.
- Keep the orchestrator permission file valid YAML: duplicate keys make the agent disappear.
