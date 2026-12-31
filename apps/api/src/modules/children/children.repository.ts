import { Inject, Injectable } from '@nestjs/common';
import type { Pool, PoolClient } from 'pg';
import { DATABASE_POOL } from '../../database/database.module';

export type ChildCurrency = 'money' | 'coins';

export interface ChildProfile {
  id: string;
  groupId: string;
  name: string;
  age: number | null;
  periodAmount: string | null;
  currency: ChildCurrency | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChildProfilePatch {
  name: string;
  age: number | null;
  periodAmount: string | null;
  currency: ChildCurrency | null;
}

export interface CreateChildRecord {
  id: string;
  groupId: string;
  name: string;
  loginCodeHash: string;
}

export const CHILD_CODE_HASH_UNIQUE_CONSTRAINT = 'child_login_code_hash_unique';

const PROFILE_COLUMNS = `id, "groupId", name, age, "periodAmount"::text, currency,
  "createdAt", "updatedAt"`;

@Injectable()
export class ChildrenRepository {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async isGroupMember(groupId: string, userId: string): Promise<boolean> {
    const result = await this.pool.query(
      `SELECT 1
       FROM "groupMembership"
       WHERE "groupId" = $1 AND "userId" = $2
       LIMIT 1`,
      [groupId, userId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  // FR-C01, FR-C02, BR-05, D-18: one checked-out client keeps the batch atomic.
  async createBatch(
    groupId: string,
    userId: string,
    children: CreateChildRecord[],
  ): Promise<ChildProfile[]> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await this.requireGroupMember(client, groupId, userId);
      const profiles: ChildProfile[] = [];
      for (const child of children) {
        const result = await client.query<ChildProfile>(
          `INSERT INTO child (id, "groupId", name, "loginCodeHash")
           VALUES ($1, $2, $3, $4)
           RETURNING ${PROFILE_COLUMNS}`,
          [child.id, child.groupId, child.name, child.loginCodeHash],
        );
        profiles.push(result.rows[0]);
      }
      await client.query('COMMIT');
      return profiles;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  // FR-C01, FR-C03, BR-05: membership and child scope are both in the database read.
  async listForGroup(groupId: string, userId: string): Promise<ChildProfile[]> {
    const result = await this.pool.query<ChildProfile>(
      `SELECT ${PROFILE_COLUMNS}
       FROM child
       WHERE "groupId" = $1
         AND EXISTS (
           SELECT 1 FROM "groupMembership"
           WHERE "groupId" = $1 AND "userId" = $2
         )
       ORDER BY "createdAt" ASC, id ASC`,
      [groupId, userId],
    );
    return result.rows;
  }

  async updateInGroup(
    groupId: string,
    childId: string,
    userId: string,
    patch: ChildProfilePatch,
  ): Promise<ChildProfile | undefined> {
    const result = await this.pool.query<ChildProfile>(
      `UPDATE child c
       SET name = $4,
           age = $5,
           "periodAmount" = $6,
           currency = $7,
           "updatedAt" = now()
       WHERE c."groupId" = $1
         AND c.id = $2
         AND EXISTS (
           SELECT 1 FROM "groupMembership" m
           WHERE m."groupId" = $1 AND m."userId" = $3
         )
       RETURNING ${PROFILE_COLUMNS}`,
      [
        groupId,
        childId,
        userId,
        patch.name,
        patch.age,
        patch.periodAmount,
        patch.currency,
      ],
    );
    return result.rows[0];
  }

  // FR-C04, BR-06, D-18: the hash swap is one atomic statement scoped by group and membership.
  // Child sessions do not exist yet (spec 009), so there is nothing to revoke here.
  async replaceCodeHash(
    groupId: string,
    childId: string,
    userId: string,
    loginCodeHash: string,
  ): Promise<ChildProfile | undefined> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query<ChildProfile>(
        `UPDATE child c
         SET "loginCodeHash" = $4, "updatedAt" = now()
         WHERE c."groupId" = $1
           AND c.id = $2
           AND EXISTS (
             SELECT 1 FROM "groupMembership" m
             WHERE m."groupId" = $1 AND m."userId" = $3
           )
         RETURNING ${PROFILE_COLUMNS}`,
        [groupId, childId, userId, loginCodeHash],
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

  private async requireGroupMember(
    client: PoolClient,
    groupId: string,
    userId: string,
  ): Promise<void> {
    const result = await client.query(
      `SELECT 1 FROM "groupMembership"
       WHERE "groupId" = $1 AND "userId" = $2`,
      [groupId, userId],
    );
    if ((result.rowCount ?? 0) === 0) {
      throw new GroupMembershipNotFoundError();
    }
  }
}

export class GroupMembershipNotFoundError extends Error {}
