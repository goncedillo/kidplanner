# Tasks 005: Groups — slice 1

- **Spec**: [spec.md](./spec.md)
- **Plan**: [plan.md](./plan.md)

Ordered checklist. Each task references what it implements.

## Slice 1: create and list groups

- [x] T01 Inspect existing auth, groups module, schema, migrations, routing, locales and Nx project names; record adjustments (FR-G02, FR-G03, BR-04)
- [x] T02 Forward migration for group and membership fields, constraints and index; verify with existing data (FR-G02, FR-G03, BR-04)
- [x] T03 Group creation service: validation, server-generated unique code, weekly default, atomic owner membership, collision retry and rollback; unit tests (FR-G02, FR-G03, BR-04)
- [x] T04 Authenticated `POST /groups` with integration tests: success, invalid input, unauthorized, client-controlled fields rejected (FR-G02, FR-G03, BR-04)
- [x] T05 Membership-filtered `GET /groups` with integration tests: two groups, seeded membership, user isolation (FR-G02, FR-G03)
- [x] T06 Protected groups page, Spanish locale strings, empty/loading/error states, read-only code and period (FR-G02, FR-G03, BR-04)
- [x] T07 Create form wired to the API; list refresh on success; input kept on failure (FR-G02, FR-G03)
- [x] T08 Playwright: create two groups, reload, read-only codes, weekly default, keyboard and responsive (FR-G02, FR-G03, BR-04)
- [x] T09 Update docs (domain-model group entity placement, decisions D-51 status), slice progress in spec, list updated docs (FR-G02, FR-G03, BR-04)

## Verification

- [x] `pnpm nx affected -t lint`
- [x] `pnpm nx affected -t test`
- [x] `pnpm nx affected -t build`
- [x] `pnpm nx affected -t e2e`
- [x] `pnpm format:check`
