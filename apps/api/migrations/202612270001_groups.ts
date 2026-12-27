import { Kysely, sql } from 'kysely';

// FR-G02, FR-G03, BR-04: groups have a persistent code and a weekly default period.
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('group')
    .addColumn('id', 'text', (column) => column.primaryKey())
    .addColumn('name', 'text', (column) => column.notNull())
    .addColumn('code', 'text', (column) => column.notNull().unique())
    .addColumn('creatorId', 'text', (column) =>
      column.notNull().references('user.id').onDelete('restrict'),
    )
    .addColumn('periodType', 'text', (column) =>
      column
        .notNull()
        .defaultTo('weekly')
        .check(sql`"periodType" in ('daily', 'weekly', 'monthly')`),
    )
    .addColumn('createdAt', 'timestamptz', (column) =>
      column.notNull().defaultTo(sql`now()`),
    )
    .addColumn('updatedAt', 'timestamptz', (column) =>
      column.notNull().defaultTo(sql`now()`),
    )
    .execute();

  await db.schema
    .createTable('groupMembership')
    .addColumn('id', 'text', (column) => column.primaryKey())
    .addColumn('userId', 'text', (column) =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('groupId', 'text', (column) =>
      column.notNull().references('group.id').onDelete('cascade'),
    )
    .addColumn('role', 'text', (column) =>
      column.notNull().check(sql`role in ('owner', 'admin')`),
    )
    .addColumn('createdAt', 'timestamptz', (column) =>
      column.notNull().defaultTo(sql`now()`),
    )
    .addUniqueConstraint('group_membership_user_group_unique', [
      'userId',
      'groupId',
    ])
    .execute();

  await db.schema
    .createIndex('group_membership_user_id_idx')
    .on('groupMembership')
    .column('userId')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('groupMembership').execute();
  await db.schema.dropTable('group').execute();
}
