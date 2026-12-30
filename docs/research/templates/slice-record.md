# Slice record template

Copy this block for each slice you complete, and append it to the log in [../001-single-vs-multi-agent.md](../001-single-vs-multi-agent.md) section 8 or a separate log file. Fill it at the end of the slice, from the session exports and the CI and review results. Do not estimate values you did not measure; write `not measured`.

## Slice

- **Spec and slice**: `NNN-<slug>`, slice `<n>`
- **Date**: YYYY-MM-DD
- **Size class**: small | medium | large (see the classification rules below)
- **Configuration**: single-agent | multi-agent
- **Base commit**: `<sha>`
- **Final commit**: `<sha>`
- **Models per role**: planner `<model>`, coder `<model>`, reviewer `<model>`, QA `<model>` (single-agent: one model per session)

## Cost

- **Total cost (USD)**:
- **Sessions counted** (main and subagents): `<count>`
- **Output tokens**:
- **Reasoning tokens**:
- **Fresh input tokens**:
- **Cache read / write tokens**:
- **Subagent invocations**: `<count>`, of which wasted (standby or accidental): `<count>`
- **Partial runs** (stopped by step or context limit): `<count>`

## Quality

- **Correction rounds until approval**: `<count>` (review: `<n>`, QA: `<n>`)
- **Reviewer findings by severity**: blocker `<n>`, major `<n>`, minor `<n>`, nit `<n>`
- **QA defects by severity**: blocker `<n>`, major `<n>`, minor `<n>`
- **CI passed on first push**: yes | no (which job failed)
- **Escaped defects after merge** (found later, within 30 days): `<count>`, with a one-line description each
- **Recurring defect classes hit** (from the checklist in D-52): list

## Human effort

- **Gates and decisions taken by the maintainer**: `<count>`
- **Active time** (estimate, marked as an estimate): `<hours>`

## Context and incidents

- **Slice size** (files changed, lines changed, acceptance criteria): `<numbers>`
- **Environment incidents** (ports, shared databases, cache, dependencies): free text
- **Notes that affect comparability**: free text

## Classification rules

- **Small**: one area (API or web), up to about five files, no new data model.
- **Medium**: one feature area with API and web, a new endpoint or screen, and tests across layers.
- **Large**: several areas, a schema change or a flow that spans more than one spec.

Classify before starting the slice, and do not change the class afterwards. If the slice changes class mid-way, record it as a note.

## Decision rule (from the study)

- Compare configurations only within the same size class.
- Main metric: cost per accepted slice at or above the quality threshold (no blocker or major defects open at approval).
- Review medians after about six slices per configuration. Before that, the data is indicative only.
