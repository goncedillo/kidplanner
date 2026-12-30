import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { GroupsService } from './groups.service';

function response(code = 'A1B2C3D4', name = 'Casa') {
  return { id: 'group-1', name, code, periodType: 'weekly' as const };
}

function databaseDouble(
  options: {
    failures?: Array<unknown | undefined>;
    membershipFailure?: unknown;
  } = {},
) {
  const failures = [...(options.failures ?? [])];
  const memberships: unknown[] = [];
  const groups: unknown[] = [];
  const transactions: unknown[] = [];
  const transaction = {
    insertInto(table: string) {
      return {
        values(value: unknown) {
          if (table === 'group') groups.push(value);
          else memberships.push(value);
          return {
            returning: () => ({
              executeTakeFirstOrThrow: async () => {
                const failure = failures.shift();
                if (failure) throw failure;
                const inserted = value as { code: string; name: string };
                return response(inserted.code, inserted.name);
              },
            }),
            execute: async () => {
              if (options.membershipFailure) throw options.membershipFailure;
              return undefined;
            },
          };
        },
      };
    },
  };
  const database = {
    transaction: () => ({
      execute: async (
        callback: (tx: typeof transaction) => Promise<unknown>,
      ) => {
        const start = groups.length;
        const membershipStart = memberships.length;
        transactions.push(transaction);
        try {
          return await callback(transaction);
        } catch (error) {
          groups.splice(start);
          memberships.splice(membershipStart);
          throw error;
        }
      },
    }),
  };
  return { database, groups, memberships, transactions };
}

describe('GroupsService.create', () => {
  it('rejects empty and whitespace-only names', async () => {
    // FR-G02: the name is the only accepted client-controlled field.
    const { database } = databaseDouble();
    const service = new GroupsService(database as never, () => 'CODE');
    await expect(service.create({ name: '' }, 'user-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.create({ name: '   ' }, 'user-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a trimmed group name longer than 80 characters', async () => {
    // FR-G02: group names are capped after trimming client whitespace.
    const { database } = databaseDouble();
    const service = new GroupsService(database as never, () => 'CODE');

    await expect(
      service.create({ name: `  ${'a'.repeat(81)}  ` }, 'user-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create({ name: `  ${'a'.repeat(80)}  ` }, 'user-1'),
    ).resolves.toMatchObject({ name: 'a'.repeat(80) });
  });

  it('rejects client-controlled code, owner and period fields', async () => {
    // FR-G03, BR-04: code and weekly period are controlled by the server.
    const { database } = databaseDouble();
    const service = new GroupsService(database as never, () => 'CODE');
    await expect(
      service.create({ name: 'Casa', code: 'OWNER-CODE' }, 'user-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create({ name: 'Casa', periodType: 'daily' }, 'user-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create({ name: 'Casa', creatorId: 'other' }, 'user-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('creates a trimmed group and owner membership atomically with a weekly period', async () => {
    // FR-G02, FR-G03, BR-04: creation and owner membership are one transaction.
    const { database, groups, memberships, transactions } = databaseDouble();
    const generator = jest.fn(() => 'PERSISTENT1');
    const service = new GroupsService(database as never, generator);

    await expect(
      service.create({ name: '  Casa  ' }, 'user-1'),
    ).resolves.toEqual(response('PERSISTENT1'));
    expect(transactions).toHaveLength(1);
    expect(groups).toEqual([
      expect.objectContaining({
        name: 'Casa',
        code: 'PERSISTENT1',
        creatorId: 'user-1',
        periodType: 'weekly',
      }),
    ]);
    expect(memberships).toEqual([
      expect.objectContaining({ userId: 'user-1', role: 'owner' }),
    ]);
  });

  it('retries a bounded number of code collisions', async () => {
    // FR-G03: database uniqueness wins and collisions use a fresh generated code.
    const collision = Object.assign(new Error('duplicate'), { code: '23505' });
    const { database } = databaseDouble({ failures: [collision] });
    const generator = jest
      .fn<() => string>()
      .mockReturnValueOnce('COLLISION')
      .mockReturnValueOnce('NEWCODE');
    const service = new GroupsService(database as never, generator);

    await expect(service.create({ name: 'Casa' }, 'user-1')).resolves.toEqual(
      response('NEWCODE'),
    );
    expect(generator).toHaveBeenCalledTimes(2);
  });

  it('rolls back the group when owner membership creation fails', async () => {
    const failure = new Error('membership failed');
    const { database, groups, memberships } = databaseDouble({
      membershipFailure: failure,
    });
    const service = new GroupsService(database as never, () => 'CODE');

    await expect(service.create({ name: 'Casa' }, 'user-1')).rejects.toBe(
      failure,
    );
    expect(groups).toHaveLength(0);
    expect(memberships).toHaveLength(0);
  });
});
