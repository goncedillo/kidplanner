# Plan 007: Tasks — slice 1

- **Spec**: [spec.md](./spec.md)
- **Status**: approved (plan gate passed)
- **ADRs**: D-18, D-35, D-53 (proposed: temporary task assignment drafts before periods)

## Technical approach

Group task CRUD, per-child assignments with a required count, and a child task list with status `pending` (FR-T01 to FR-T04). Q-01 is resolved: a partially completed multi task is not completed (BR-02). No completion or reward calculation in this slice.

Assignments are stored as explicit planning drafts, not period assignments, because periods are spec 008 (D-53). Spec 008 must migrate surviving drafts into period-bound assignments before the draft table is retired.

Follow the children module: controller, service, repository, session guard, raw SQL through the shared `pg.Pool` (D-18). No new dependencies.

## Out of scope

Kid completion, admin approval, notifications (FR-T05, BR-03), period closing and rewards (spec 008).

## Domain model

`Task` is group-owned with a title and kind `simple | multi`. A planning draft is one task, one child and a required count: simple is always 1, multi is a positive integer per child. Drafts are documented separately from the period-bound `TaskAssignment` (D-53).

Until period support exists, every draft shows `pending`. That is not a persisted completion state.

## API (run 1)

Relative to `/api/groups/:groupId`, behind the auth guard. Membership comes from the session user; unknown or inaccessible resources return 404; unknown fields return 400.

- `GET /tasks`, `POST /tasks` (`{ title, kind }`), `PATCH /tasks/:taskId` (`{ title, kind }`), `DELETE /tasks/:taskId`.
- `PUT /children/:childId/tasks/:taskId` (`{ requiredCount }`): simple requires 1; multi requires a positive integer in the PostgreSQL integer range.
- `DELETE /children/:childId/tasks/:taskId`.
- `GET /children/:childId/tasks`: task id, title, kind, required count, `status: "pending"`.

Changing a task's kind while it has drafts returns 409. Assignment upserts and kind changes lock the task row in a transaction, so they cannot race.

## Data and migrations (run 1)

Forward Kysely migration with `up` and `down` in `apps/api/migrations`, run through `DIRECT_DATABASE_URL`:

- `task`: id, group FK with cascade, trimmed bounded title, kind check, timestamps, group index.
- `task_assignment_draft`: id, group, task and child references with same-group constraints, `requiredCount` positive integer check, unique task and child pair, listing indexes, cascades from group, child and task.

No period, completion or status column.

## Frontend (run 2)

Protected group tasks route linked from group navigation, reusing the children client and session conventions:

- Catalogue: create, edit, and delete with confirmation.
- Child selector; assign and unassign tasks; per-child counts for multi tasks.
- Selected child's list with title, kind, count and a textual `pending` status.
- Loading, empty, validation and error states; preserve input on failure; refresh lists after mutations.
- Spanish locale strings; HEROUI v3 and `DESIGN.md` tokens; responsive layout; visible focus.

Designs: omit approval, notification, reward, history and period controls. Do not imply an active period.

## Testing

- API unit: validation, counts, simple count of 1, conflict mapping.
- API integration on real PostgreSQL (required in CI, never skipped): migrations, CRUD, two children with different multi counts, reassignment, unassignment, pending list, uniqueness, cascades, invalid values, concurrent kind and assignment writes, unauthenticated access, non-member and foreign ids.
- Playwright (run 2): CRUD with confirmation, one multi task to two children with different counts, unassign, validation, empty and error states, keyboard, desktop and mobile on Chromium and WebKit, long titles without overflow.

## Risks

- Drafts must be migrated in spec 008 before removal (D-53).
- Deleting a task removes its drafts; history design belongs to spec 008.
- Designs include later-slice actions; do not copy them literally.
- Local HEROUI v3 docs were not available during planning: read the installed component API first.

## Rollout

Apply the forward migration through `DIRECT_DATABASE_URL` before deploying API and web. Smoke test: group isolation, task CRUD, two per-child counts, pending list. Keep spec 007 in progress.

## Note (D-55)

The draft table described above was renamed to `task_assignment` by migration `202701010001_rename_task_assignments`, and assignments have no period until the period feature (D-55). This plan is kept as written at approval time.
