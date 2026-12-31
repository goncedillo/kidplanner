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
- [x] T08 Protected group navigation and children client on the existing session pattern (FR-C01, FR-C02, FR-C03)
- [x] T09 Names-list creation form and one-time reveal for every created code, copy feedback, errors, no automatic retry; Spanish locale (FR-C02, BR-05)
- [x] T10 Child list and accessible edit form for name, age, amount and currency, with loading, empty and error states; Spanish locale (FR-C01, FR-C03)
- [x] T11 Playwright: three-child creation, copy, dismiss/reload, edit persistence, isolation and error states, responsive and keyboard (FR-C01, FR-C02, FR-C03, BR-05)
- [x] T12 Affected web typecheck and Playwright through Nx (FR-C01, FR-C02, FR-C03, BR-05)
- [x] T13 Update plan, tasks and domain-model child entity; record slice 1 without closing spec 006 (FR-C01, FR-C02, FR-C03, BR-05)

Slice 1 is complete. Spec 006 remains in progress for slice 2: FR-C04 and BR-06 (code regeneration, session revocation and history).

## Verification

- [x] `pnpm nx affected -t lint typecheck test build --skip-nx-cache --parallel=3`
- [x] `pnpm nx affected -t e2e --skip-nx-cache`
- [ ] PostgreSQL integration ran in CI, not skipped (CI-only gate)
- [x] `pnpm format:check` (local `.playwright-mcp/` and `artifacts/` ignored)
- [x] Docs updated and listed

## Slice 2: regenerate code

- [x] T14 Repository and service: atomic hash replacement, scoped, bounded collision retry; unit tests (FR-C04, BR-06)
- [x] T15 Endpoint with `no-store`; PostgreSQL integration tests (FR-C04, BR-06)
- [x] T16 Web client, confirmation, one-time reveal, Spanish locale (FR-C04)
- [x] T17 Playwright: regenerate flow, old code no longer matches, no persistence, 390x844 (FR-C04, BR-06)
- [ ] Spec 009: revoke child sessions on regeneration (deferred, BR-06)
