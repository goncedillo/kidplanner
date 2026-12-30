# Tasks 006: Children — slice 1

- **Spec**: [spec.md](./spec.md)
- **Plan**: [plan.md](./plan.md)

Ordered checklist. Each task references what it implements.

## Slice 1: add, list and edit children

- [x] T01 Inspect migrations, `pg.Pool`, auth guard, routing and the empty children module; record deviations (FR-C01, FR-C02, FR-C03, BR-05)
- [x] T02 Forward child migration with constraints and group index; verify against PostgreSQL (FR-C01, FR-C03, BR-05)
- [x] T03 D-10 code generation, normalization and hashing; unit tests; no plaintext logged or persisted (FR-C02, BR-05)
- [x] T04 Raw `pg` repository and atomic batch creation with scoped membership and bounded collision retries; unit tests for validation, rollback and retry (FR-C01, FR-C02, BR-05)
- [x] T05 Authenticated list and edit endpoints, group-scoped; no code or hash in responses; unit tests for invalid and unauthorized cases (FR-C01, FR-C03, BR-05)
- [x] T06 PostgreSQL integration tests: creation, collision, rollback, isolation, cross-group ids, list and edit; CI must not skip (FR-C01, FR-C02, FR-C03, BR-05)
- [x] T07 Affected API typecheck and tests through Nx (FR-C01, FR-C02, FR-C03, BR-05)
- [ ] T08 Protected group navigation and children client on the existing session pattern (FR-C01, FR-C02, FR-C03)
- [ ] T09 Names-list creation form and one-time reveal for every created code, copy feedback, errors, no automatic retry; Spanish locale (FR-C02, BR-05)
- [ ] T10 Child list and accessible edit form for name, age, amount and currency, with loading, empty and error states; Spanish locale (FR-C01, FR-C03)
- [ ] T11 Playwright: three-child creation, copy, dismiss/reload, edit persistence, isolation and error states, responsive and keyboard (FR-C01, FR-C02, FR-C03, BR-05)
- [ ] T12 Affected web typecheck and Playwright through Nx (FR-C01, FR-C02, FR-C03, BR-05)
- [ ] T13 Update plan, tasks and domain-model child entity; record slice 1 without closing spec 006 (FR-C01, FR-C02, FR-C03, BR-05)

## Verification

- [ ] `pnpm nx affected -t lint typecheck test build`
- [ ] `pnpm nx affected -t e2e`
- [ ] PostgreSQL integration ran in CI, not skipped
- [ ] `pnpm format:check` (ignore local QA artifacts)
- [ ] Docs updated and listed
