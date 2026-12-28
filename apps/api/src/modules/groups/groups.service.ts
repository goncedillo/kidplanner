import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { randomBytes, randomUUID } from 'node:crypto';
import { Kysely } from 'kysely';
import { DATABASE } from '../../database/database.module';
import type { AppDatabase } from '../../database/database.types';

export const GROUP_CODE_GENERATOR = Symbol('GROUP_CODE_GENERATOR');
const CODE_ATTEMPTS = 5;
const GROUP_NAME_MAX_LENGTH = 80;

export type GroupResponse = Pick<
  AppDatabase['group'],
  'id' | 'name' | 'code' | 'periodType'
>;

@Injectable()
export class GroupsService {
  constructor(
    @Inject(DATABASE) private readonly database: Kysely<AppDatabase>,
    @Inject(GROUP_CODE_GENERATOR)
    private readonly generateCode: () => string,
  ) {}

  async create(input: unknown, userId: string): Promise<GroupResponse> {
    // FR-G02, FR-G03, BR-04: only the trimmed name is client-controlled.
    const body = this.objectBody(input);
    if (Object.keys(body).some((key) => key !== 'name')) {
      throw new BadRequestException('Invalid group fields');
    }
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) throw new BadRequestException('Group name is required');
    if (name.length > GROUP_NAME_MAX_LENGTH) {
      throw new BadRequestException(
        'Group name must be 80 characters or fewer',
      );
    }

    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
      const groupId = randomUUID();
      const code = this.generateCode();
      try {
        return await this.database
          .transaction()
          .execute(async (transaction) => {
            const group = await transaction
              .insertInto('group')
              .values({
                id: groupId,
                name,
                code,
                creatorId: userId,
                periodType: 'weekly',
              })
              .returning(['id', 'name', 'code', 'periodType'])
              .executeTakeFirstOrThrow();

            await transaction
              .insertInto('groupMembership')
              .values({
                id: randomUUID(),
                userId,
                groupId,
                role: 'owner',
              })
              .execute();
            return group;
          });
      } catch (error) {
        if (this.isUniqueViolation(error) && attempt < CODE_ATTEMPTS - 1) {
          continue;
        }
        throw error;
      }
    }
    throw new InternalServerErrorException('Unable to generate a unique code');
  }

  async listFor(userId: string): Promise<GroupResponse[]> {
    // FR-G02, Q-04: membership is the access boundary, not creator ownership.
    return this.database
      .selectFrom('groupMembership')
      .innerJoin('group', 'group.id', 'groupMembership.groupId')
      .select(['group.id', 'group.name', 'group.code', 'group.periodType'])
      .where('groupMembership.userId', '=', userId)
      .orderBy('group.createdAt', 'asc')
      .execute();
  }

  private objectBody(input: unknown): Record<string, unknown> {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException('A group body is required');
    }
    return input as Record<string, unknown>;
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    );
  }
}

export function generateGroupCode(): string {
  // FR-G03: the random code is generated server-side and remains persistent.
  return randomBytes(4).toString('hex').toUpperCase();
}
