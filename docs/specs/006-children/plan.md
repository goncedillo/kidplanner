# Plan 006: Children — slice 1

- **Spec**: [spec.md](./spec.md)
- **Status**: slice 1 complete; spec remains in progress for slice 2
- **ADRs**: D-10, D-18, D-35

## Technical approach

Implement FR-C01, FR-C02, FR-C03 and BR-05 for slice 1: a group admin creates children from a list of names, receives each code once, lists the group's children and edits their name, age and period amount. Q-02 and Q-03 are resolved.

Batch creation is atomic. The API generates codes and returns plaintext only in the successful creation response. The web app keeps that response only in component memory until dismissed or navigated away. No child account is made.

Out of scope: deletion, code regeneration, session revocation, child sessions, kid sign-in and task assignment. FR-C04 and BR-06 remain for slice 2.

## Affected projects

- `@kidplanner/api`: children module, migration, repository, service, controller and tests; reuse the global `pg.Pool` and the auth guard.
- `@kidplanner/web`: protected group-children route, group navigation, children client, forms, list, one-time reveal and Spanish locale entries.
- `@kidplanner/web-e2e`: Playwright flows and regression coverage.
- No new library, no `infra/` change, no new dependency.

## Data access (D-18)

The child repository uses parameterized raw SQL through the shared `pg.Pool`, as D-18 requires. Do not use Kysely as the query layer for this module.

Known deviation: the groups module merged in spec 005 uses Kysely for its queries. That is recorded as a follow-up (see Risks); it is not corrected silently in this slice.

## Domain model

Use [Child](../../domain-model.md): each record belongs to exactly one group; no identity is shared between groups and no Better Auth user exists for a child (FR-C01, BR-05, Q-03).

Names-only creation leaves age, period amount and currency unset (nullable). Never assign a reward silently. An edit sets name, age, amount and `money | coins` together. Amounts are non-negative exact decimals; age is a non-negative integer.

## API

All endpoints require the admin session guard and check group membership from the session user. Owners and members have the same child permissions. A child id is scoped to the requested group. Inaccessible groups and children return the same not-found response.

- `POST /api/groups/:groupId/children`: body `{ names: string[] }`. Validate a non-empty list of trimmed, non-empty, bounded names; reject unknown fields. Returns the created children and their plaintext codes once, in input order. No hashes.
- `GET /api/groups/:groupId/children`: returns profiles, including unset fields. Never codes or hashes.
- `PATCH /api/groups/:groupId/children/:childId`: updates name, age, period amount and currency; returns the profile without code or hash.

Creation responses are `Cache-Control: no-store`. Codes never go in URLs or logs.

## Data and migrations

Forward migration in `apps/api/migrations` with `up` and `down`. Table `child`: primary key, non-null group foreign key with the existing cascade convention, non-empty name, nullable age, nullable exact amount and currency, unique non-null `loginCodeHash`, timestamps, group index. Check constraints for non-negative values and `money | coins` when set.

Codes: CSPRNG, D-10 alphabet (12 Crockford base32 characters), display `XXXX-XXXX-XXXX`. Normalize per D-10 before SHA-256. Persist only the hash. The whole batch is one transaction on a checked-out client; any failure rolls back the batch. Retry only the named hash-uniqueness collision, bounded, with a fresh transaction.

## Frontend

Each group card links to a protected children page under `/admin`. Desktop and mobile add-children designs are adapted to a names list and to several codes, not to the single example.

- Creation: names form; after success, every code is shown with its child's name, a copy action, a one-time warning and copy feedback. Codes stay in component memory only, never in browser storage, route state, caches or logs. Reload or reopen never shows a code.
- No automatic retry of an ambiguous create failure: a committed response may have been lost. Say so; codes cannot be recovered in this slice.
- List and edit: name, age, amount per period and currency; unset fields shown as unconfigured. Loading, empty, error and keyboard states. Preserve input on failure.
- Spanish locale keys, HEROUI components, semantic `DESIGN.md` tokens. No regeneration, period editing or task controls.

## Testing

- API unit: validation, D-10 generation, normalization and hashing, no client-controlled credentials, bounded collision retries, rollback, no secret-bearing errors.
- API PostgreSQL integration (real database, required in CI, must fail rather than skip): three-name atomic creation, distinct hashes, no plaintext at rest, real uniqueness collision and rollback, membership isolation, cross-group child ids, unauthenticated requests, invalid input, list and edit without code or hash, same name in two groups as two identities.
- Playwright: group navigation; create three names; one-time codes and copy feedback; dismiss, reload and reopen without codes; edit persistence; error and empty states; keyboard; desktop and mobile layout (44 px targets, no horizontal overflow with long names, incl. the success message).
- Reference FR-C01, FR-C02, FR-C03 and BR-05 in code and tests.
- Slice 1 verification is complete. Playwright uses its configured web server with `reuseExistingServer: false` and runs the children flows on Chromium and WebKit. Codes exist only in the mocked creation response during each test run and are not written to test artifacts.

## Risks

- A lost creation response or a reload before copying makes the code unrecoverable until slice 2. Communicated in the UI and the handoff.
- Unset configuration must be handled explicitly by future reward logic.
- Follow-up: the groups module uses Kysely queries, against D-18 rule 1. To resolve in a separate change: migrate the groups repository to raw `pg` or record an ADR that changes D-18.
- HEROUI v3 API must be checked against the installed package before coding; do not copy the exported HTML.

## Rollout

Apply the forward migration through the direct connection before API and web deploy. Smoke test: authenticated group access, three-name batch, copy and one-time disappearance, edit persistence.

Slice 1 is complete; spec 006 remains in progress for slice 2 (FR-C04, BR-06: code regeneration, session revocation and history).

## Slice 2: regenerate code (FR-C04, BR-06, Q-06)

- API: `POST /api/groups/:groupId/children/:childId/regenerate-code`, membership guard (any group member: owner or admin), as in slice 1, and group scope in one `UPDATE ... WHERE EXISTS` through the shared pool (D-18). Replaces `loginCodeHash` with the SHA-256 of a fresh D-10 CSPRNG code; bounded retry only on the named hash collision. Response: profile plus the code, `no-store`. Inaccessible group, foreign child or unknown id return 404.
- No migration. Session revocation is a no-op until spec 009 creates `child_session`.
- Web: "Regenerar código" per child with an inline confirmation; the new code uses the same one-time reveal and copy card, kept only in component memory; failures are not retried automatically.
- Tests: service unit, PostgreSQL integration (old hash gone, history kept, isolation, collision), Playwright on Chromium and WebKit (incl. 390x844).
