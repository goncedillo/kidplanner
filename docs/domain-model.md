# Domain model

Proposed entities and relationships. Adjust as the questions in [requirements.md](./requirements.md) get resolved. The database is PostgreSQL on Neon (see D-07 in [decisions.md](./decisions.md)).

## Entities

### User (admin)

- `id`
- `email`
- `provider` (`google` | `email`)
- `displayName`

### Group

- `id`
- `name`
- `code` (generated, read-only, shareable)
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
- `age`
- `periodAmount` (total possible amount per period, see BR-01, Q-02)
- `currency` (`money` | `coins`)
- `loginCode` (unique, long and random; it is the child's identity and credential; can be regenerated, BR-06, Q-06)

### Period

- `id`
- `groupId` → Group
- `startsAt`, `endsAt` (length given by `Group.periodType`, Q-08)
- `status` (`open` | `closed`)

### Group settings

- `periodType` (`daily` | `weekly` | `monthly`, default `weekly`, Q-08)

### Task

- `id`
- `groupId` → Group
- `title`
- `kind` (`simple` | `multi`)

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
Group 1─* Task
Group 1─* Period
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

Deleting a `Group` deletes in cascade: its `GroupMembership`, `Child` (and their login codes), `Task`, `TaskAssignment`, `TaskCompletion`, `Period` and `PeriodResult` (BR-07, Q-09).
