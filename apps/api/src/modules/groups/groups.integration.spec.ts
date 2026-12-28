import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';
import type { AppDatabase } from '../../database/database.types';
import { AuthGuard } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import { GroupsController } from './groups.controller';
import { GroupsService } from './groups.service';

interface StoredGroup {
  id: string;
  name: string;
  code: string;
  periodType: 'weekly';
  creatorId: string;
  createdAt: string;
}

function memoryDatabase() {
  const groups: StoredGroup[] = [];
  const memberships: Array<{
    id: string;
    userId: string;
    groupId: string;
    role: 'owner' | 'admin';
  }> = [];
  const transaction = {
    insertInto(table: string) {
      return {
        values(value: StoredGroup & { id: string }) {
          return {
            returning: () => ({
              executeTakeFirstOrThrow: async () => {
                const group = {
                  ...value,
                  createdAt: String(groups.length),
                } as StoredGroup;
                if (groups.some((item) => item.code === group.code)) {
                  throw Object.assign(new Error('duplicate'), {
                    code: '23505',
                    constraint: 'group_code_unique',
                  });
                }
                groups.push(group);
                return group;
              },
            }),
            execute: async () => {
              if (table === 'groupMembership') {
                memberships.push(value);
              }
            },
          };
        },
      };
    },
  };

  return {
    groups,
    memberships,
    transaction: () => ({
      execute: async (
        callback: (tx: typeof transaction) => Promise<unknown>,
      ) => {
        const groupStart = groups.length;
        const membershipStart = memberships.length;
        try {
          return await callback(transaction);
        } catch (error) {
          groups.splice(groupStart);
          memberships.splice(membershipStart);
          throw error;
        }
      },
    }),
    selectFrom: (table: string) => {
      let memberUserId = '';
      const select = {
        innerJoin: () => select,
        select: () => select,
        where: (_column: string, _operator: string, value: string) => {
          memberUserId = value;
          return select;
        },
        orderBy: () => select,
        execute: async () =>
          memberships
            .filter((membership) => membership.userId === memberUserId)
            .map((membership) =>
              groups.find((group) => group.id === membership.groupId)!,
            ),
      };
      expect(table).toBe('groupMembership');
      return select;
    },
  };
}

const postgresUrl = process.env.TEST_DATABASE_URL;

function postgresDatabase() {
  if (!postgresUrl) {
    throw new Error(
      'TEST_DATABASE_URL is required for PostgreSQL-backed group tests',
    );
  }
  const pool = new Pool({ connectionString: postgresUrl });
  return {
    database: new Kysely<AppDatabase>({
      dialect: new PostgresDialect({ pool }),
    }),
  };
}

describe('groups HTTP integration', () => {
  let app: INestApplication;
  let url: string;
  let database: ReturnType<typeof memoryDatabase>;
  let nextCode: number;

  beforeEach(async () => {
    database = memoryDatabase();
    nextCode = 0;
    await startApp(new GroupsService(database as never, nextGeneratedCode));
  });

  afterEach(async () => app?.close());

  function nextGeneratedCode() {
    return `CODE000${++nextCode}`;
  }

  async function startApp(groups: GroupsService) {
    const auth = {
      getSession: jest.fn(async (headers: Headers) => {
        const token = headers.get('authorization');
        return token?.startsWith('Bearer user-')
          ? { session: { id: 'session' }, user: { id: token.slice(7) } }
          : null;
      }),
    };
    const module = await Test.createTestingModule({
      controllers: [GroupsController],
      providers: [
        AuthGuard,
        { provide: AuthService, useValue: auth },
        { provide: GroupsService, useValue: groups },
      ],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0);
    url = await app.getUrl();
  }

  function request(user: string, method = 'GET', body?: unknown) {
    return fetch(`${url}/api/groups`, {
      method,
      headers: {
        Authorization: `Bearer ${user}`,
        'Content-Type': 'application/json',
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  it('creates an authenticated group with an owner membership and weekly default', async () => {
    // FR-G02, FR-G03, BR-04 scenario 1: server-owned code, owner and period.
    const response = await request('user-1', 'POST', { name: '  Casa  ' });
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      id: expect.any(String),
      name: 'Casa',
      code: 'CODE0001',
      periodType: 'weekly',
    });
    expect(database.memberships[0]).toMatchObject({
      userId: 'user-1',
      groupId: database.groups[0].id,
      role: 'owner',
    });
  });

  const postgresIt = postgresUrl ? it : it.skip;

  postgresIt(
    'retries a real 23505 group-code violation and persists only the successful transaction',
    async () => {
      // FR-G03, D-51: PostgreSQL uniqueness retries with a freshly generated code.
      await app.close();
      const { database: postgres } = postgresDatabase();
      const userId = 'user-postgres-collision';
      await postgres
        .deleteFrom('groupMembership')
        .where('userId', '=', userId)
        .execute();
      await postgres
        .deleteFrom('group')
        .where((eb) =>
          eb.or([
            eb('id', '=', 'existing-collision-group'),
            eb('code', '=', 'CODE0001'),
            eb('creatorId', '=', userId),
          ]),
        )
        .execute();
      await postgres.deleteFrom('user').where('id', '=', userId).execute();
      try {
        await postgres
          .insertInto('user')
          .values({
            id: userId,
            name: 'Collision Test',
            email: `${userId}@example.test`,
            emailVerified: false,
            image: null,
          })
          .execute();
        await postgres
          .insertInto('group')
          .values({
            id: 'existing-collision-group',
            name: 'Existing',
            code: 'CODE0001',
            creatorId: userId,
            periodType: 'weekly',
          })
          .execute();
        const service = new GroupsService(postgres, nextGeneratedCode);
        await startApp(service);

        const response = await request(userId, 'POST', {
          name: 'Casa',
        });

        expect(response.status).toBe(201);
        await expect(response.json()).resolves.toMatchObject({
          code: 'CODE0002',
        });
        const created = await postgres
          .selectFrom('group')
          .selectAll()
          .where('name', '=', 'Casa')
          .execute();
        expect(created).toHaveLength(1);
        expect(
          await postgres
            .selectFrom('groupMembership')
            .selectAll()
            .where('groupId', '=', created[0].id)
            .execute(),
        ).toHaveLength(1);
      } finally {
        await app?.close();
        await postgres
          .deleteFrom('groupMembership')
          .where('userId', '=', userId)
          .execute();
        await postgres
          .deleteFrom('group')
          .where('creatorId', '=', userId)
          .execute();
        await postgres.deleteFrom('user').where('id', '=', userId).execute();
        await postgres.destroy();
      }
    },
  );

  postgresIt(
    'rolls back the group on a real membership FK failure',
    async () => {
      // FR-G02, D-51: a PostgreSQL membership FK failure rolls back the group row.
      await app.close();
      const { database: postgres } = postgresDatabase();
      const userId = 'user-postgres-rollback';
      const groupName = 'Rollback Casa';
      await postgres
        .deleteFrom('group')
        .where('name', '=', groupName)
        .execute();
      await postgres.deleteFrom('user').where('id', '=', userId).execute();
      await postgres
        .insertInto('user')
        .values({
          id: userId,
          name: 'Rollback Test',
          email: `${userId}@example.test`,
          emailVerified: false,
          image: null,
        })
        .execute();
      const failingDatabase = {
        ...postgres,
        transaction: () => ({
          execute: (callback: (transaction: never) => Promise<unknown>) =>
            postgres.transaction().execute(async (transaction) =>
              callback({
                insertInto: (table: 'group' | 'groupMembership') => {
                  const insert = transaction.insertInto(table);
                  if (table !== 'groupMembership') return insert;
                  return {
                    ...insert,
                    values: (value: Record<string, unknown>) =>
                      insert.values({ ...value, userId: 'missing-user' }),
                  };
                },
              } as never),
            ),
        }),
      } as unknown as Kysely<AppDatabase>;

      try {
        await startApp(new GroupsService(failingDatabase, nextGeneratedCode));
        const response = await request(userId, 'POST', { name: groupName });

        expect(response.status).toBe(500);
        expect(
          await postgres
            .selectFrom('group')
            .selectAll()
            .where('name', '=', groupName)
            .execute(),
        ).toHaveLength(0);
      } finally {
        await app?.close();
        await postgres
          .deleteFrom('group')
          .where('name', '=', groupName)
          .execute();
        await postgres.deleteFrom('user').where('id', '=', userId).execute();
        await postgres.destroy();
      }
    },
  );

  it.each([
    {},
    { name: '' },
    { name: 'Casa', code: 'CLIENT' },
    { name: 'Casa', creatorId: 'user-2' },
    { name: 'Casa', periodType: 'daily' },
  ])('rejects invalid or client-controlled fields: %p', async (body) => {
    // FR-G03, BR-04: clients cannot provide persisted server-controlled fields.
    const response = await request('user-1', 'POST', body);
    expect(response.status).toBe(400);
  });

  it('rejects unauthenticated requests', async () => {
    const get = await fetch(`${url}/api/groups`);
    const post = await fetch(`${url}/api/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Casa' }),
    });
    expect(get.status).toBe(401);
    expect(post.status).toBe(401);
  });

  it('lists two created groups and a seeded membership only for their user', async () => {
    // FR-G02 scenario 1b and Q-04: membership, not creator id, filters the list.
    expect((await request('user-1', 'POST', { name: 'Casa' })).status).toBe(
      201,
    );
    expect((await request('user-1', 'POST', { name: 'Verano' })).status).toBe(
      201,
    );
    database.groups.push({
      id: 'seeded-group',
      name: 'Familia de Ana',
      code: 'SEEDED01',
      periodType: 'weekly',
      creatorId: 'user-2',
      createdAt: '0',
    });
    database.memberships.push(
      {
        id: 'seeded-membership-user-1',
        userId: 'user-1',
        groupId: 'seeded-group',
        role: 'admin',
      },
      {
        id: 'seeded-membership-user-2',
        userId: 'user-2',
        groupId: 'seeded-group',
        role: 'owner',
      },
    );
    expect((await request('user-2', 'POST', { name: 'Privado' })).status).toBe(
      201,
    );

    const own = (await (await request('user-1')).json()) as Array<{
      name: string;
    }>;
    const other = (await (await request('user-2')).json()) as Array<{
      name: string;
    }>;
    expect(own.map((group: { name: string }) => group.name)).toEqual([
      'Casa',
      'Verano',
      'Familia de Ana',
    ]);
    expect(other.map((group: { name: string }) => group.name)).toEqual([
      'Familia de Ana',
      'Privado',
    ]);
    expect(JSON.stringify(own)).not.toContain('Privado');
  });
});
