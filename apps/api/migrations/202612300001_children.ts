import { Kysely, sql } from 'kysely';

// FR-C01, FR-C02, FR-C03, BR-05: child profiles keep only hashed credentials.
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('child')
    .addColumn('id', 'text', (column) => column.primaryKey())
    .addColumn('groupId', 'text', (column) =>
      column.notNull().references('group.id').onDelete('cascade'),
    )
    .addColumn('name', 'text', (column) =>
      column.notNull().check(sql`length(trim(name)) between 1 and 80`),
    )
    .addColumn('age', 'integer', (column) =>
      column.check(sql`age is null or age >= 0`),
    )
    .addColumn('periodAmount', 'numeric', (column) =>
      column.check(sql`"periodAmount" is null or "periodAmount" >= 0`),
    )
    .addColumn('currency', 'text', (column) =>
      column.check(sql`currency is null or currency in ('money', 'coins')`),
    )
    .addColumn('loginCodeHash', 'text', (column) => column.notNull())
    .addColumn('createdAt', 'timestamptz', (column) =>
      column.notNull().defaultTo(sql`now()`),
    )
    .addColumn('updatedAt', 'timestamptz', (column) =>
      column.notNull().defaultTo(sql`now()`),
    )
    .addUniqueConstraint('child_login_code_hash_unique', ['loginCodeHash'])
    .addCheckConstraint(
      'child_period_amount_currency_pair',
      sql`("periodAmount" is null) = (currency is null)`,
    )
    .execute();

  await db.schema
    .createIndex('child_group_id_idx')
    .on('child')
    .column('groupId')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('child').execute();
}
