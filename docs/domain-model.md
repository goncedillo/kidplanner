# Domain model

Proposed entities and relationships. Adjust as the questions in [requirements.md](./requirements.md) get resolved. The database is PostgreSQL on Neon (see D-07 in [decisions.md](./decisions.md)).

## Entities

### User (admin)

Managed by Better Auth (D-09) as the `user` table.

- `id`
- `email`
- `name` (display name)
- `emailVerified`

Related authentication tables, also managed by Better Auth:

- `session`: `id`, `token`, `userId` → User, `expiresAt`, `ipAddress`, `userAgent`
- `account`: `id`, `userId` → User, `providerId` (`google` or `credential`), `accountId`, provider tokens
- `verification`: `identifier`, `token`, `expiresAt` (used by the email OTP flow, Q-10)

A User may belong to several groups through `GroupMembership`. Children are not authentication accounts (see Child below).

### Group

- `id`
- `name`
- `code` (generated, read-only, shareable)
- `periodType` (`daily` | `weekly` | `monthly`, default `weekly`, Q-08)
- `createdBy` → User

### GroupMembership

User ↔ Group relation. An admin may belong to several groups and a group may have several admins (Q-04).

- `userId` → User
- `groupId` → Group
- `role` (`owner` | `member`). The owner is the creator; only the owner removes admins or deletes the group. Both roles have the same data permissions (Q-05, FR-G04 to FR-G06).

### Child

A data record, not a user account. The child signs in only with its code.

- `id`
- `groupId` → Group (exactly one group, Q-03, BR-05)
- `name`
- `age` (nullable until configured)
- `periodAmount` (nullable; total possible amount per period, see BR-01, Q-02)
- `currency` (`money` | `coins`, nullable and paired with `periodAmount`)
- `loginCodeHash` (SHA-256 of the normalized login code, unique; it is the child's identity and credential. The plaintext code is shown only when created or regenerated and is never stored, D-10, BR-06, Q-06)

### ChildSession

A device session obtained with the login code (D-10). The child has no Better Auth `user` or `session` row.

- `id`
- `childId` → Child
- `tokenHash` (SHA-256 of the opaque bearer token, unique)
- `createdAt`
- `lastUsedAt`
- `expiresAt` (one year of inactivity, sliding, D-10)

Rotating the login code deletes all sessions of the child (BR-06). Sign-out deletes only the current session.

### Period

- `id`
- `groupId` → Group
- `startsAt`, `endsAt` (length given by `Group.periodType`, Q-08)
- `status` (`open` | `closed`)

### Task

- `id`
- `groupId` → Group
- `title`
- `kind` (`simple` | `multi`)

### TaskAssignmentDraft

Temporary Task ↔ Child planning relation. It is not a period assignment and has no `periodId`; D-53 requires spec 008 to migrate surviving drafts into `TaskAssignment` records before retiring this entity. For multi tasks it stores the per-child repetition target.

- `id`
- `groupId` → Group
- `taskId` → Task
- `kind` (copied from Task and kept equal to it)
- `childId` → Child
- `requiredCount` (1 for simple; N for multi)

### TaskAssignment

Task ↔ Child relation inside a period. For multi tasks it stores the number of repetitions.

- `id`
- `taskId` → Task
- `childId` → Child
- `periodId` → Period
- `requiredCount` (1 for simple; N for multi)

### TaskCompletion

One record each time a child marks a repetition.

- `id`
- `assignmentId` → TaskAssignment
- `completedAt`
- `status` (`pending` | `approved`), see BR-03
- `approvedBy` → User (nullable)
- `approvedAt` (nullable)

### PeriodResult

Result calculated per child when a period closes. Kept as history (BR-08). No payments are processed (Q-07).

- `id`
- `periodId` → Period
- `childId` → Child
- `totalTasks` (number of assigned tasks, BR-02)
- `completedTasks` (tasks fully approved, BR-02)
- `reward` (see BR-01)

## Relationships

```
User 1─* GroupMembership *─1 Group
Group 1─* Child
Child 1─* ChildSession
Group 1─* Task
Group 1─* Period
Task 1─* TaskAssignmentDraft *─1 Child
Task 1─* TaskAssignment *─1 Child
Period 1─* TaskAssignment
TaskAssignment 1─* TaskCompletion
Period 1─* PeriodResult *─1 Child
```

## Reward calculation

```
reward(child, period) = child.periodAmount × completedTasks / totalTasks
totalTasks     = number of the child's TaskAssignments in the period
completedTasks = number of those assignments whose completions are all approved
                 (count of approved TaskCompletion = requiredCount)
```

Implemented in `libs/shared/domain` (`calculateReward`). The function is unit-based and does not depend on task kind, so the multi-task rule (BR-02) is applied when building the counts.

## Deletion

Deleting a `Group` deletes in cascade: its `GroupMembership`, `Child` (and their `ChildSession` rows), `Task`, `TaskAssignmentDraft`, `TaskAssignment`, `TaskCompletion`, `Period` and `PeriodResult` (BR-07, Q-09, D-53).
