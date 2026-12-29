# Plan 005: Groups — slice 1

- **Spec**: [spec.md](./spec.md)
- **Status**: in-progress (slice 1 implementation complete and verified)
- **ADRs**: D-35 (designs), D-51 (atomic creation and persistent group codes)

## Technical approach

Implement only FR-G02 and FR-G03 (scenarios 1 and 1b). An authenticated admin creates a group and its owner membership atomically, then sees it in a membership-filtered list. The code and the weekly period are shown read-only (BR-04, Q-04, Q-08).

Out of scope for this slice: join, edit, admin removal, deletion, children, periods.

## Affected projects

- `apps/api`: `modules/groups` and the existing authentication integration.
- `apps/web`: protected admin groups page, groups feature and Spanish locale entries.
- `libs/shared`: only if an existing contract fits; no new library.
- E2E: extend the existing `apps/web-e2e` project.
- `infra/`: no change expected; migration runs through the existing procedure.

HEROUI v3 (`@heroui/react`, `@heroui/styles`) is already a dependency of `apps/web`. No new UI dependency and no ADR for it.

## Domain model

Use `Group` and `GroupMembership` from `domain-model.md`. The creator becomes owner. `Group.periodType` defaults to `weekly` (BR-04, Q-08).

## API

- `POST /groups`: authenticated admin sends `{ name }`. The server validates a non-empty trimmed name, generates the code, sets `periodType = weekly` and creates the group and the owner membership in one transaction. Returns `{ id, name, code, periodType }`. Client-supplied code, owner or period are rejected.
- `GET /groups`: returns `{ id, name, code, periodType }` for the memberships of the authenticated user.
- The user comes from the session only. Follow the existing error and response conventions.

## Data and migrations

Inspect the existing schema and migration conventions first (T01). Add only what is missing: group id, name, unique generated code, creator reference, `periodType` with allowed values; membership user and group foreign keys, role, unique `(userId, groupId)`, index on user. The migration is forward and compatible with existing data.

The code is generated server-side with a secure random source. Uniqueness is enforced by the database; collisions are handled with bounded retries. Group and membership are rolled back together on failure.

## Frontend

Protected admin groups page using existing routing and session patterns. Name form, creation feedback, list of names with read-only codes and the localized weekly period. The list refreshes after creation. Empty, loading, validation and request-error states; the typed name is kept on failure. Spanish strings from locale files, HEROUI components and `DESIGN.md` tokens. The `period-settings` mockup is used only as visual reference; deferred controls are not implemented.

## Testing

- API unit: validation, server-controlled fields, code generation and collision retry, transactional failure.
- API integration: authenticated creation and owner membership, default period, two groups for one admin, list including a seeded membership, isolation between users, unauthenticated and invalid requests, uniqueness and rollback.
- Playwright: sign in, create "Casa" and a second group, check names, codes and weekly period after reload; empty, validation and error states; keyboard and responsive access.
- Reference FR-G02, FR-G03 and BR-04 in code and tests.

## Risks

- Only a deferred settings mockup exists for the create/list layout; design judgement is needed and will be reviewed.
- Existing code, schema and migration conventions were inspected in T01 and the implementation follows them.
- Codes are visible to members and will serve joins later. The generated group code uses 32 bits (D-51), so the join slice must define abuse protection (including rate limiting, expiry or another accepted control).

## Rollout

Apply the forward migration before deploying API and web. Smoke test: sign-in, creation, two-group list, code persistence and weekly display. Follow the existing release process. The spec stays open for the follow-up slices.

## Design mapping (slice 1, from designer)

- Page: `h1` heading and "Crear grupo" primary `Button` in one row (stacked on mobile); groups as `Card` list (two columns from `md`, one column below).
- Each card: `Card.Title` as `h2`, read-only code in a static `Surface variant="secondary"` with `font-mono tabular-nums` (not an input, no copy button), and the weekly period as static text.
- Create: `Modal` (`Modal.Dialog`, `Modal.Header`, `Modal.Body`, `Modal.Footer`) with one `TextField` (`Label`, `Input`, `FieldError`) and a read-only period `Surface`. Submit `Button` with `isLoading`.
- States: `Skeleton` cards while loading (`aria-busy`), empty `Surface` with the create action, `Alert status="danger"` with retry on request error, `Alert status="success"` after creation.
- Tokens: semantic only (`bg-background`, `bg-surface`, `bg-surface-secondary`, `bg-accent`, `text-danger`, `text-muted`, `shadow-surface`, `shadow-overlay`, `rounded-xl`). No raw Stitch palette.
- A11y: focus moves to the name input on open, Escape closes and focus returns to the trigger; touch targets at least 44px.
- Deferred (not mapped): join, period editing, admin management, delete, children, settings icon, copy-code, role badges.
- i18n keys: `groups.*` in Spanish locale files (title, createAction, emptyTitle/Description, loadingLabel, listLabel, nameLabel/Placeholder/Required, periodLabel/Weekly/ReadOnlyDescription, codeLabel/ReadOnlyDescription, createModalTitle, createSubmit/Creating, createSuccess*, requestErrorTitle, createRequestErrorTitle, requestErrorDescription, retry, close).

## Technical notes (type changes)

- `createdAt` and `updatedAt` are typed `Generated<Date>` on `group`, `groupMembership` and the Better Auth tables. This matches the `now()` defaults in the migrations; no migration was changed and no runtime behaviour changed.
- The Better Auth table types were touched in this slice (cross-spec, see 001-admin-auth). `SessionAuth.session` in `auth.guard.ts` is still loosely typed; accepted for slice 1, since the groups code only reads `user.id`.
