import { Kysely, sql } from 'kysely';

// D-55: rename period-less planning assignments without changing their shape.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    alter table task_assignment_draft rename to task_assignment;
    alter table task_assignment rename constraint task_assignment_draft_task_child_unique to task_assignment_task_child_unique;
    alter table task_assignment rename constraint task_assignment_draft_task_group_kind_fk to task_assignment_task_group_kind_fk;
    alter table task_assignment rename constraint task_assignment_draft_child_group_fk to task_assignment_child_group_fk;
    alter table task_assignment rename constraint "task_assignment_draft_groupId_fkey" to "task_assignment_groupId_fkey";
    alter table task_assignment rename constraint task_assignment_draft_check to task_assignment_check;
    alter table task_assignment rename constraint task_assignment_draft_pkey to task_assignment_pkey;
    alter index task_assignment_draft_child_group_idx rename to task_assignment_child_group_idx;
    alter index task_assignment_draft_task_group_idx rename to task_assignment_task_group_idx
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`
    alter index task_assignment_child_group_idx rename to task_assignment_draft_child_group_idx;
    alter index task_assignment_task_group_idx rename to task_assignment_draft_task_group_idx;
    alter table task_assignment rename constraint task_assignment_task_child_unique to task_assignment_draft_task_child_unique;
    alter table task_assignment rename constraint task_assignment_task_group_kind_fk to task_assignment_draft_task_group_kind_fk;
    alter table task_assignment rename constraint task_assignment_child_group_fk to task_assignment_draft_child_group_fk;
    alter table task_assignment rename constraint "task_assignment_groupId_fkey" to "task_assignment_draft_groupId_fkey";
    alter table task_assignment rename constraint task_assignment_check to task_assignment_draft_check;
    alter table task_assignment rename constraint task_assignment_pkey to task_assignment_draft_pkey;
    alter table task_assignment rename to task_assignment_draft
  `.execute(db);
}
