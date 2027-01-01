# Tasks 007: Tasks — slice 1

- **Spec**: [spec.md](./spec.md)
- **Plan**: [plan.md](./plan.md)

Ordered checklist. Each task references what it implements.

## Prerequisites

- [x] T01 Record D-53 (proposed) and document drafts in the domain model. (FR-T02, FR-T03, BR-02)
- [x] T02 Mark spec 007 in-progress when implementation starts. (FR-T04, BR-02)

## Run 1: API

- [x] T03 Task and draft-assignment migration with same-group constraints, indexes, cascades; verify on PostgreSQL. (FR-T01, FR-T02, FR-T03)
- [x] T04 Tasks module: validated, group-scoped catalogue create, list, update, delete; 404 isolation. (FR-T01, FR-T02)
- [x] T05 Transactional assignment upsert and delete with per-child counts, simple count of 1, and serialization against kind changes (409). (FR-T02, FR-T03)
- [x] T06 Scoped child task list with derived `pending` status. (FR-T03, FR-T04)
- [x] T07 Unit and PostgreSQL integration coverage for every API flow; no completion logic. (FR-T01 to FR-T04, BR-02)
- [x] T08 Affected API typecheck, lint, test and build through Nx. (FR-T01 to FR-T04)

## Run 2: web

- [x] T09 Typed task and assignment clients on the existing session pattern. (FR-T01, FR-T03, FR-T04)
- [x] T10 Protected navigation, child selector and pending list with loading, empty and error states. (FR-T04)
- [x] T11 Catalogue create, edit and confirmed delete; Spanish strings; HEROUI controls. (FR-T01, FR-T02)
- [x] T12 Per-child assign, count edit and unassign; preserve input on errors. (FR-T02, FR-T03, FR-T04)
- [x] T13 Playwright: CRUD, two different counts, pending lists, failure states, keyboard, responsive on Chromium and WebKit. (FR-T01 to FR-T04)
- [x] T14 Affected web typecheck, lint, test, build and e2e through Nx. (FR-T01 to FR-T04)

## Verification

- [x] `pnpm nx affected -t lint typecheck test build`
- [ ] `pnpm nx affected -t e2e`
- [ ] PostgreSQL integration ran in CI, not skipped
- [ ] Docs updated and listed; spec stays in-progress after slice 1
