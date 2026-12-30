import { Inject, Injectable } from '@nestjs/common';
import type { Pool } from 'pg';
import { DATABASE_POOL } from '../../database/database.module';

export interface GroupResponse {
  id: string;
  name: string;
  code: string;
  periodType: 'daily' | 'weekly' | 'monthly';
}

export interface CreateGroupRecord {
  id: string;
  name: string;
  code: string;
  creatorId: string;
  periodType: 'weekly';
  membershipId: string;
}

@Injectable()
export class GroupsRepository {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  // FR-G02, FR-G03, BR-04, D-18: creation and owner membership are one transaction.
  async createWithOwner(input: CreateGroupRecord): Promise<GroupResponse> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query<GroupResponse>(
        `INSERT INTO "group" (id, name, code, "creatorId", "periodType")
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, name, code, "periodType"`,
        [input.id, input.name, input.code, input.creatorId, input.periodType],
      );
      await client.query(
        `INSERT INTO "groupMembership" (id, "userId", "groupId", role)
         VALUES ($1, $2, $3, 'owner')`,
        [input.membershipId, input.creatorId, input.id],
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

  // FR-G02, Q-04, D-18: membership is the access boundary, not creator ownership.
  async listForUser(userId: string): Promise<GroupResponse[]> {
    const result = await this.pool.query<GroupResponse>(
      `SELECT g.id, g.name, g.code, g."periodType"
       FROM "groupMembership" m
       INNER JOIN "group" g ON g.id = m."groupId"
       WHERE m."userId" = $1
       ORDER BY g."createdAt" ASC`,
      [userId],
    );
    return result.rows;
  }
}
