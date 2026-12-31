import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  CHILD_CODE_HASH_UNIQUE_CONSTRAINT,
  ChildrenRepository,
  GroupMembershipNotFoundError,
  type ChildCurrency,
  type ChildProfile,
  type ChildProfilePatch,
} from './children.repository';
import { hashChildCode } from './child-code';

export const CHILD_CODE_GENERATOR = Symbol('CHILD_CODE_GENERATOR');
const CODE_ATTEMPTS = 5;
const CHILD_NAME_MAX_LENGTH = 80;
const BATCH_MAX_LENGTH = 50;
const CHILD_AGE_MAX = 150;

export interface CreatedChildProfile extends Omit<ChildProfile, 'groupId'> {
  code: string;
}

@Injectable()
export class ChildrenService {
  constructor(
    private readonly children: ChildrenRepository,
    @Inject(CHILD_CODE_GENERATOR)
    private readonly generateCode: () => string,
  ) {}

  async create(input: unknown, groupId: string, userId: string) {
    const body = this.objectBody(input, 'A children body is required');
    if (Object.keys(body).some((key) => key !== 'names')) {
      throw new BadRequestException('Invalid children fields');
    }
    if (!Array.isArray(body.names) || body.names.length === 0) {
      throw new BadRequestException('At least one child name is required');
    }
    if (body.names.length > BATCH_MAX_LENGTH) {
      throw new BadRequestException('At most 50 children can be added at once');
    }
    const names = body.names.map((value) => this.parseName(value));

    if (!(await this.children.isGroupMember(groupId, userId))) {
      throw new NotFoundException();
    }

    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
      const generated = names.map((name) => {
        const code = this.generateCode();
        return {
          id: randomUUID(),
          name,
          code,
          loginCodeHash: hashChildCode(code),
        };
      });
      try {
        const created = await this.children.createBatch(
          groupId,
          userId,
          generated.map(({ id, name: childName, loginCodeHash }) => ({
            id,
            groupId,
            name: childName,
            loginCodeHash,
          })),
        );
        // FR-C02, D-10: plaintext leaves the service only in this creation response.
        return created.map((profile, index) => {
          const safeProfile = {
            id: profile.id,
            name: profile.name,
            age: profile.age,
            periodAmount: profile.periodAmount,
            currency: profile.currency,
            createdAt: profile.createdAt,
            updatedAt: profile.updatedAt,
          };
          return { ...safeProfile, code: generated[index].code };
        });
      } catch (error) {
        if (error instanceof GroupMembershipNotFoundError) {
          throw new NotFoundException();
        }
        if (this.isCodeHashCollision(error)) {
          if (attempt < CODE_ATTEMPTS - 1) continue;
          // FR-C02, D-10: do not expose PostgreSQL collision details or hashes.
          throw new InternalServerErrorException(
            'Unable to generate unique codes',
          );
        }
        throw error;
      }
    }
    throw new InternalServerErrorException('Unable to generate unique codes');
  }

  async listFor(groupId: string, userId: string): Promise<ChildProfile[]> {
    // FR-C01, BR-05: inaccessible groups look the same as unknown groups.
    if (!(await this.children.isGroupMember(groupId, userId))) {
      throw new NotFoundException();
    }
    return this.children.listForGroup(groupId, userId);
  }

  async update(
    input: unknown,
    groupId: string,
    childId: string,
    userId: string,
  ): Promise<ChildProfile> {
    const patch = this.parsePatch(input);
    const updated = await this.children.updateInGroup(
      groupId,
      childId,
      userId,
      patch,
    );
    if (!updated) throw new NotFoundException();
    return updated;
  }

  async regenerateCode(
    groupId: string,
    childId: string,
    userId: string,
  ): Promise<CreatedChildProfile> {
    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
      const code = this.generateCode();
      try {
        const profile = await this.children.replaceCodeHash(
          groupId,
          childId,
          userId,
          hashChildCode(code),
        );
        if (!profile) throw new NotFoundException();
        // FR-C04, BR-06, D-10: the new plaintext leaves only in this response.
        return {
          id: profile.id,
          name: profile.name,
          age: profile.age,
          periodAmount: profile.periodAmount,
          currency: profile.currency,
          createdAt: profile.createdAt,
          updatedAt: profile.updatedAt,
          code,
        };
      } catch (error) {
        if (this.isCodeHashCollision(error) && attempt < CODE_ATTEMPTS - 1) {
          continue;
        }
        if (this.isCodeHashCollision(error)) break;
        throw error;
      }
    }
    throw new InternalServerErrorException('Unable to generate a unique code');
  }

  private parsePatch(input: unknown): ChildProfilePatch {
    const body = this.objectBody(input, 'A child profile body is required');
    const accepted = ['name', 'age', 'periodAmount', 'currency'];
    if (
      Object.keys(body).some((key) => !accepted.includes(key)) ||
      Object.keys(body).length !== accepted.length
    ) {
      throw new BadRequestException('Invalid child fields');
    }
    const age = body.age;
    if (
      age !== null &&
      (!Number.isInteger(age) ||
        (age as number) < 0 ||
        (age as number) > CHILD_AGE_MAX)
    ) {
      // FR-C03: reject values PostgreSQL's integer column cannot safely accept.
      throw new BadRequestException(
        'Age must be an integer between 0 and 150 or null',
      );
    }
    const amount = body.periodAmount;
    if (
      amount !== null &&
      (typeof amount !== 'string' || !/^\d+(\.\d{1,2})?$/.test(amount))
    ) {
      // FR-C03: exact decimal strings avoid JavaScript floating-point coercion.
      throw new BadRequestException(
        'Period amount must be a non-negative decimal with at most 2 places or null',
      );
    }
    const currency = body.currency;
    if (currency !== null && currency !== 'money' && currency !== 'coins') {
      throw new BadRequestException('Currency must be money, coins or null');
    }
    if ((amount === null) !== (currency === null)) {
      throw new BadRequestException(
        'Period amount and currency must be set together',
      );
    }
    return {
      name: this.parseName(body.name),
      age: age as number | null,
      periodAmount: amount as string | null,
      currency: currency as ChildCurrency | null,
    };
  }

  private parseName(value: unknown): string {
    const name = typeof value === 'string' ? value.trim() : '';
    if (!name) throw new BadRequestException('Child name is required');
    if (name.length > CHILD_NAME_MAX_LENGTH) {
      throw new BadRequestException(
        'Child name must be 80 characters or fewer',
      );
    }
    return name;
  }

  private objectBody(input: unknown, message: string): Record<string, unknown> {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException(message);
    }
    return input as Record<string, unknown>;
  }

  private isCodeHashCollision(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505' &&
      'constraint' in error &&
      error.constraint === CHILD_CODE_HASH_UNIQUE_CONSTRAINT
    );
  }
}
