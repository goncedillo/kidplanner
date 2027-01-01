# Handoff

Working state for the next session. Overwrite it at the end of each run. One page at most. It is not a requirement and not a decision: those live in `requirements.md`, `decisions.md` and the specs.

Last updated: 2027-01-01.

## Merged

- 005 groups slice 1 (PR #47) and raw-pg refactor (PR #48).
- 006 children slices 1 and 2 (PRs #50, #51). Index update (#52).
- 007 tasks slice 1 (PR #53), API and web.
- D-55 docs and handoff (PR #54).
- Tasks rename to period-less `task_assignment` (PR #55).

## In progress

- `docs/d54-coder-permissions`: adds routine file and shell operations to the coder agent (D-54). Not merged. Apply after merge, then restart opencode.
- `docs/study-measurement-rule`: study 001 cost rule and the recalculated 006 slice 2 record. Not merged.
- Orchestrator permission file: applied locally by the owner, not committed. Keep it out of commits.

## Next step

1. Merge `docs/d54-coder-permissions` and restart opencode. Check that a routine command no longer asks.
2. Merge `docs/study-measurement-rule`.
3. Spec 006 stays `in-progress` until spec 009 revokes child sessions (BR-06).
4. Spec 007 stays `in-progress` until FR-T05 and BR-03 (kid completion and approval, spec 009) and the period feature (spec 008) are done.

## Open decisions

- D-54: routine permissions and minor-fix policy. `proposed`; accept after the next feature shows the guards hold.
- D-55: period-less assignments. `proposed`; the period field arrives with spec 008.
- Study 001: `proposed` until six slices per configuration. Current: multi 3, single 2.
- Tool caveat: `kysely-ctl migrate down` prints the wrong migration name when reverting. Check the schema, not the label.

## Working rules learned

- Review the final commit, not memory. A reviewer once read an old copy of `requirements.md`. Another one flagged a constraint name that a migration run disproved.
- Verify migrations one at a time, each in its own batch, on a scratch database.
- Narrow runs finish; broad runs run out of steps. Split by API and web, and by closing pass.
- A provider quota stops the run with no work lost. Stop and ask; do not retry.
- Name sessions by feature and slice, so exports can be grouped.
- Keep agent permission files valid YAML: duplicate keys make the agent disappear.
