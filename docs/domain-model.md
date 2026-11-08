# Domain model

Proposed entities and relationships. Adjust as the questions in [requirements.md](./requirements.md) get resolved. The database is not decided yet (see D-07 in [decisions.md](./decisions.md)).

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
User ↔ Group relation. An admin may belong to several groups and a group may have several admins (see Q-04 and Q-05).
- `userId` → User
- `groupId` → Group
- `role` (`owner` | `member`)

### Child
- `id`
- `groupId` → Group (see Q-03)
- `name`
- `age`
- `weeklyAmount` (total possible weekly amount, see BR-01)
- `currency` (`money` | `coins`)
- `loginCode` (generated, used by the child to sign in)

### Period
- `id`
- `groupId` → Group
- `startsAt`, `endsAt`
- `status` (`open` | `closed`)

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
Result calculated per child when a period closes.
- `id`
- `periodId` → Period
- `childId` → Child
- `totalTasks`
- `completedTasks` (approved only)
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
reward(child, period) = child.weeklyAmount × completedTasks / totalTasks
totalTasks     = Σ requiredCount of the child's TaskAssignments in the period
completedTasks = Σ TaskCompletion with status = approved
```

Implemented in `libs/shared/domain` (`calculateReward`).
