# Tasks 011: Workflow simplification

- **Spec**: [spec.md](./spec.md)
- **Plan**: [plan.md](./plan.md)

## Tasks

- [x] T01 Keep `spec.md` and D-49 aligned; annotate D-42's apply-step amendment without deleting history; record D-25/D-41 superseded. (Scenarios 1–3; D-42, D-49)
- [x] T02 Add `release.yml` triggers, `main` restriction and push-range detection for API, web and infra. Verify unrelated pushes skip the production job and dispatch selects all components. (Scenarios 1–2; D-49)
- [x] T03 Add the single production job, ordered conditional steps and release concurrency. Verify skipped components do not block later steps. (Scenarios 1–3; D-49)
- [x] T04 Migrations on every release. Verify missing credentials or failure stop later steps. (Scenarios 1, 3; D-18, D-49)
- [x] T05 Infra: fresh plan, fail-closed guards, sanitized summary, apply of the exact saved plan. Test destructive, IAM, secret and malformed plans. (Scenarios 1–3; D-42, D-49)
- [x] T06 API: WIF deploy, immutable digest, existing smoke test; verify reauthentication and failure propagation. (Scenarios 1–3; D-49)
- [x] T07 Web: build and deploy with existing variables and secrets; verify API-only, web-only, infra-only and shared-lib paths. (Scenarios 1–3; D-49)
- [x] T08 Remove the four replaced workflows and `workflow_run` wiring; confirm `infra-pr.yml` and `infra-plan.yml` are unchanged. (Scenarios 1–3; D-42, D-49)
- [x] T09 At close: spec status `done`, index updated, docs listed. Complete after the owner-only controlled production run evidence is recorded. (D-30, D-49)

## Verification

- [x] YAML, job conditions, pinned actions, fixture tests for change and guard cases.
- [x] Non-main dispatch, multi-commit pushes, overlapping runs, failure propagation, full manual recovery (static/fixture evidence; live recovery remains owner-only).
- [x] Affected Nx checks recorded.
- [ ] With owner approval: controlled production run evidence and smoke result (not run by the coder; owner-only).

Evidence (close, 2026-12-27): manual `Production release` run 52129824120 on main `83b2469` succeeded: migrations, infra apply (0 changes), API image by SHA, digest deploy, health smoke test, web build and Worker deploy. `GET /api/health` and `https://my.kidplanner.app/` both return 200. Single production approval per release (D-49).
