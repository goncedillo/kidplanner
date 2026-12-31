import { Kysely, sql } from 'kysely';

// FR-T01, FR-T02, FR-T03, BR-02, D-53: periods are deferred; drafts are planning-only.
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('task')
    .addColumn('id', 'text', (column) => column.primaryKey())
    .addColumn('groupId', 'text', (column) =>
      column.notNull().references('group.id').onDelete('cascade'),
    )
    .addColumn('title', 'text', (column) =>
      column.notNull().check(sql`length(trim(title)) between 1 and 120`),
    )
    .addColumn('kind', 'text', (column) =>
      column.notNull().check(sql`kind in ('simple', 'multi')`),
    )
    .addColumn('createdAt', 'timestamptz', (column) =>
      column.notNull().defaultTo(sql`now()`),
    )
    .addColumn('updatedAt', 'timestamptz', (column) =>
      column.notNull().defaultTo(sql`now()`),
    )
    .addUniqueConstraint('task_id_group_unique', ['id', 'groupId'])
    .addUniqueConstraint('task_id_group_kind_unique', ['id', 'groupId', 'kind'])
    .execute();

  await db.schema
    .createIndex('task_group_id_idx')
    .on('task')
    .column('groupId')
    .execute();

  await sql`
    alter table child
    add constraint child_id_group_unique unique (id, "groupId")
  `.execute(db);

  await db.schema
    .createTable('task_assignment_draft')
    .addColumn('id', 'text', (column) => column.primaryKey())
    .addColumn('groupId', 'text', (column) =>
      column.notNull().references('group.id').onDelete('cascade'),
    )
    .addColumn('taskId', 'text', (column) => column.notNull())
    .addColumn('kind', 'text', (column) => column.notNull())
    .addColumn('childId', 'text', (column) => column.notNull())
    .addColumn('requiredCount', 'integer', (column) =>
      column
        .notNull()
        .check(sql`"requiredCount" > 0`)
        .check(sql`kind <> 'simple' or "requiredCount" = 1`),
    )
    .addColumn('createdAt', 'timestamptz', (column) =>
      column.notNull().defaultTo(sql`now()`),
    )
    .addColumn('updatedAt', 'timestamptz', (column) =>
      column.notNull().defaultTo(sql`now()`),
    )
    .addUniqueConstraint('task_assignment_draft_task_child_unique', [
      'taskId',
      'childId',
    ])
    .addForeignKeyConstraint(
      'task_assignment_draft_task_group_kind_fk',
      ['taskId', 'groupId', 'kind'],
      'task',
      ['id', 'groupId', 'kind'],
      (constraint) => constraint.onDelete('cascade'),
    )
    .addForeignKeyConstraint(
      'task_assignment_draft_child_group_fk',
      ['childId', 'groupId'],
      'child',
      ['id', 'groupId'],
      (constraint) => constraint.onDelete('cascade'),
    )
    .execute();

  await db.schema
    .createIndex('task_assignment_draft_child_group_idx')
    .on('task_assignment_draft')
    .columns(['groupId', 'childId'])
    .execute();
  await db.schema
    .createIndex('task_assignment_draft_task_group_idx')
    .on('task_assignment_draft')
    .columns(['groupId', 'taskId'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('task_assignment_draft').execute();
  await sql`alter table child drop constraint child_id_group_unique`.execute(
    db,
  );
  await db.schema.dropTable('task').execute();
}
