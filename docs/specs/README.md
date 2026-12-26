# Specs

Feature specifications used by the lightweight spec-driven development (SDD) workflow (see D-30).

A spec is the working document for one feature. It references the source-of-truth IDs in [../requirements.md](../requirements.md), [../domain-model.md](../domain-model.md) and [../decisions.md](../decisions.md); it does not duplicate them.

## Structure

```
docs/specs/
  README.md          this index and the rules
  _template/         copy these files to start a spec
    spec.md
    plan.md
    tasks.md
  NNN-<slug>/        one folder per feature
    spec.md
    plan.md
    tasks.md
```

- `NNN` is the next free three-digit number.
- `<slug>` is kebab-case English (for example `admin-auth`).

## Lifecycle

Every spec has a `Status` in `spec.md`:

- `draft`: being written, not ready to implement.
- `approved`: reviewed and accepted; implementation can start.
- `in-progress`: tasks are being executed.
- `done`: implemented, verified and docs updated.
- `superseded by NNN-<slug>`: replaced by a newer spec. Keep the folder for history; never delete it.

## Workflow

1. **Specify**: copy `_template/` to `NNN-<slug>/` and fill `spec.md`. Resolve the related `Q-*` first.
2. **Clarify**: ask one question at a time, with options and a recommendation. Record answers in `requirements.md`.
3. **Plan**: fill `plan.md`. If a technical choice is new, add an ADR in `decisions.md`.
4. **Tasks**: break the plan into an ordered checklist in `tasks.md`.
5. **Implement**: follow the tasks; reference `FR-*` / `BR-*` / `NFR-*` in code and tests.
6. **Verify**: run the affected Nx targets (lint, test, build, e2e).
7. **Close**: set the status to `done`, update `requirements.md` / `domain-model.md` / `decisions.md`, and list the updated docs.

## Rules

- `requirements.md` is the source of truth for requirements and rules. A spec only references IDs.
- A spec must not introduce an `FR-*`, `BR-*`, `NFR-*` or `Q-*`; create or change it in `requirements.md` first.
- Technical choices go to `decisions.md` as an ADR, not only in `plan.md`.
- One feature per spec. Split large features instead of creating an oversized spec.
- Keep the three files of a spec in sync while the work evolves.

## Index

| ID                                                            | Title                                   | Status   | Requirements                                                                                                     |
| ------------------------------------------------------------- | --------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------- |
| [001-admin-auth](./001-admin-auth/)                           | Admin auth                              | done     | FR-G01, Q-10, D-09, D-29, NFR-06                                                                                 |
| [002-database-backups](./002-database-backups/)               | Database backups                        | deferred | NFR-06, NFR-07, NFR-09, D-19                                                                                     |
| [003-dev-workflow](./003-dev-workflow/)                       | Multi-agent development workflow        | done     | D-31, D-32, D-33                                                                                                 |
| [004-board-stitch-intake](./004-board-stitch-intake/)         | Board and Stitch intake                 | draft    | D-34, D-35                                                                                                       |
| [005-groups](./005-groups/)                                   | Groups                                  | draft    | FR-G02 to FR-G07, BR-07, Q-04, Q-05, Q-08, Q-09                                                                  |
| [006-children](./006-children/)                               | Children                                | draft    | FR-C01 to FR-C04, BR-05, BR-06, Q-02, Q-03, Q-06                                                                 |
| [007-tasks](./007-tasks/)                                     | Tasks                                   | draft    | FR-T01 to FR-T05, BR-02, BR-03, Q-01                                                                             |
| [008-period-history](./008-period-history/)                   | Period closing and history              | draft    | FR-P01 to FR-P04, BR-01, BR-04, BR-08, Q-01, Q-02, Q-07, Q-08                                                    |
| [009-kids-app](./009-kids-app/)                               | Kids app                                | draft    | FR-K01 to FR-K06, BR-03, NFR-01                                                                                  |
| [010-infra-iac](./010-infra-iac/)                             | Infrastructure as code (prod bootstrap) | draft    | NFR-06, NFR-07, NFR-09, D-24, D-41                                                                               |
| [011-workflow-simplification](./011-workflow-simplification/) | Workflow simplification                 | draft    | Simplify GitHub Actions workflows: fewer production approvals, path filters for infra/web/api, one release path. |
