import { Inject, Injectable } from '@nestjs/common';
import type { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { DATABASE_POOL } from '../../database/database.module';

export type TaskKind = 'simple' | 'multi';

export interface TaskRecord {
  id: string;
  groupId: string;
  title: string;
  kind: TaskKind;
  createdAt: Date;
  updatedAt: Date;
}

export interface AssignmentRecord {
  id: string;
  groupId: string;
  taskId: string;
  kind: TaskKind;
  childId: string;
  requiredCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChildTaskRecord {
  id: string;
  title: string;
  kind: TaskKind;
  requiredCount: number;
  status: 'pending';
}

export class TaskKindConflictError extends Error {}
export class TaskResourceNotFoundError extends Error {}
export class SimpleTaskCountError extends Error {}

const TASK_COLUMNS = `id, "groupId", title, kind, "createdAt", "updatedAt"`;
const ASSIGNMENT_COLUMNS = `id, "groupId", "taskId", kind, "childId", "requiredCount", "createdAt", "updatedAt"`;

@Injectable()
export class TasksRepository {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async isGroupMember(groupId: string, userId: string): Promise<boolean> {
    const result = await this.pool.query(
      `SELECT 1 FROM "groupMembership"
       WHERE "groupId" = $1 AND "userId" = $2
       LIMIT 1`,
      [groupId, userId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async create(
    groupId: string,
    userId: string,
    title: string,
    kind: TaskKind,
  ): Promise<TaskRecord | undefined> {
    const result = await this.pool.query<TaskRecord>(
      `INSERT INTO task (id, "groupId", title, kind)
       SELECT $4, $1, $3, $5
       WHERE EXISTS (
         SELECT 1 FROM "groupMembership" WHERE "groupId" = $1 AND "userId" = $2
       )
       RETURNING ${TASK_COLUMNS}`,
      [groupId, userId, title, randomUUID(), kind],
    );
    return result.rows[0];
  }

  async listForGroup(groupId: string, userId: string): Promise<TaskRecord[]> {
    const result = await this.pool.query<TaskRecord>(
      `SELECT ${TASK_COLUMNS} FROM task
       WHERE "groupId" = $1
         AND EXISTS (
           SELECT 1 FROM "groupMembership" WHERE "groupId" = $1 AND "userId" = $2
         )
       ORDER BY "createdAt" ASC, id ASC`,
      [groupId, userId],
    );
    return result.rows;
  }

  async update(
    groupId: string,
    taskId: string,
    userId: string,
    title: string,
    kind: TaskKind,
  ): Promise<TaskRecord> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const task = await client.query<TaskRecord>(
        `SELECT ${TASK_COLUMNS} FROM task t
         WHERE t.id = $2 AND t."groupId" = $1
           AND EXISTS (
             SELECT 1 FROM "groupMembership" m
             WHERE m."groupId" = $1 AND m."userId" = $3
           )
         FOR UPDATE`,
        [groupId, taskId, userId],
      );
      if (!task.rows[0]) throw new TaskResourceNotFoundError();

      // D-18, D-53: locking serializes kind changes with assignment upserts.
      if (task.rows[0].kind !== kind) {
        const drafts = await client.query(
          `SELECT 1 FROM task_assignment_draft WHERE "taskId" = $1 LIMIT 1`,
          [taskId],
        );
        if ((drafts.rowCount ?? 0) > 0) throw new TaskKindConflictError();
      }

      const result = await client.query<TaskRecord>(
        `UPDATE task SET title = $3, kind = $4, "updatedAt" = now()
         WHERE id = $1 AND "groupId" = $2
         RETURNING ${TASK_COLUMNS}`,
        [taskId, groupId, title, kind],
      );
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  async delete(
    groupId: string,
    taskId: string,
    userId: string,
  ): Promise<boolean> {
    const result = await this.pool.query(
      `DELETE FROM task t
       WHERE t.id = $2 AND t."groupId" = $1
         AND EXISTS (
           SELECT 1 FROM "groupMembership" m
           WHERE m."groupId" = $1 AND m."userId" = $3
         )`,
      [groupId, taskId, userId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async upsertAssignment(
    groupId: string,
    childId: string,
    taskId: string,
    userId: string,
    requestedCount: number,
  ): Promise<AssignmentRecord> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const task = await client.query<TaskRecord>(
        `SELECT ${TASK_COLUMNS} FROM task t
         WHERE t.id = $2 AND t."groupId" = $1
           AND EXISTS (
             SELECT 1 FROM "groupMembership" m
             WHERE m."groupId" = $1 AND m."userId" = $3
           )
         FOR UPDATE`,
        [groupId, taskId, userId],
      );
      const child = await client.query(
        `SELECT 1 FROM child c
         WHERE c.id = $2 AND c."groupId" = $1
           AND EXISTS (
             SELECT 1 FROM "groupMembership" m
             WHERE m."groupId" = $1 AND m."userId" = $3
           )`,
        [groupId, childId, userId],
      );
      if (!task.rows[0] || (child.rowCount ?? 0) === 0) {
        throw new TaskResourceNotFoundError();
      }
      if (task.rows[0].kind === 'simple' && requestedCount !== 1) {
        throw new SimpleTaskCountError();
      }
      const requiredCount = requestedCount;
      const result = await client.query<AssignmentRecord>(
        `INSERT INTO task_assignment_draft
           (id, "groupId", "taskId", kind, "childId", "requiredCount")
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT ("taskId", "childId") DO UPDATE SET
           kind = EXCLUDED.kind,
           "requiredCount" = EXCLUDED."requiredCount",
           "updatedAt" = now()
         RETURNING ${ASSIGNMENT_COLUMNS}`,
        [
          randomUUID(),
          groupId,
          taskId,
          task.rows[0].kind,
          childId,
          requiredCount,
        ],
      );
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  async deleteAssignment(
    groupId: string,
    childId: string,
    taskId: string,
    userId: string,
  ): Promise<boolean> {
    const result = await this.pool.query(
      `DELETE FROM task_assignment_draft d
       WHERE d."groupId" = $1 AND d."childId" = $2 AND d."taskId" = $3
         AND EXISTS (
           SELECT 1 FROM "groupMembership" m
           WHERE m."groupId" = $1 AND m."userId" = $4
         )
         AND EXISTS (
           SELECT 1 FROM child c
           WHERE c.id = $2 AND c."groupId" = $1
         )
         AND EXISTS (
           SELECT 1 FROM task t
           WHERE t.id = $3 AND t."groupId" = $1
         )`,
      [groupId, childId, taskId, userId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async listChildTasks(
    groupId: string,
    childId: string,
    userId: string,
  ): Promise<ChildTaskRecord[]> {
    const result = await this.pool.query<ChildTaskRecord>(
      `SELECT t.id, t.title, t.kind, d."requiredCount", 'pending'::text AS status
       FROM child c
       JOIN task_assignment_draft d
         ON d."childId" = c.id AND d."groupId" = c."groupId"
       JOIN task t ON t.id = d."taskId" AND t."groupId" = d."groupId"
       WHERE c.id = $2 AND c."groupId" = $1
         AND EXISTS (
           SELECT 1 FROM "groupMembership" m
           WHERE m."groupId" = $1 AND m."userId" = $3
         )
       ORDER BY d."createdAt" ASC, d.id ASC`,
      [groupId, childId, userId],
    );
    return result.rows;
  }

  async childExists(
    groupId: string,
    childId: string,
    userId: string,
  ): Promise<boolean> {
    const result = await this.pool.query(
      `SELECT 1 FROM child c
       WHERE c.id = $2 AND c."groupId" = $1
         AND EXISTS (
           SELECT 1 FROM "groupMembership" m
           WHERE m."groupId" = $1 AND m."userId" = $3
         )`,
      [groupId, childId, userId],
    );
    return (result.rowCount ?? 0) > 0;
  }
}
