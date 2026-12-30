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

const postgresUrl = process.env.TEST_DATABASE_URL;
const userIds = [
  'user-groups-integration-1',
  'user-groups-integration-2',
  'user-groups-postgres-missing',
];

function requirePostgresInCi() {
  if (!postgresUrl && process.env.CI) {
    throw new Error(
      'TEST_DATABASE_URL is required for PostgreSQL-backed group tests in CI',
    );
  }
  return postgresUrl ? it : it.skip;
}

const postgresIt = requirePostgresInCi();

function postgresDatabase() {
  if (!postgresUrl) {
    throw new Error(
      'TEST_DATABASE_URL is required for PostgreSQL-backed group tests',
    );
  }
  const pool = new Pool({ connectionString: postgresUrl });
  return new Kysely<AppDatabase>({ dialect: new PostgresDialect({ pool }) });
}

describe('groups HTTP integration', () => {
  let app: INestApplication | undefined;
  let url: string;
  let database: Kysely<AppDatabase>;
  let nextCode: number;

  beforeEach(async () => {
    database = postgresDatabase();
    nextCode = 0;
    await cleanDatabase();
    await database
      .insertInto('user')
      .values([
        ...userIds.slice(0, 2).map((id, index) => ({
          id,
          name: `Groups Test ${index + 1}`,
          email: `${id}@example.test`,
          emailVerified: false,
          image: null,
        })),
      ])
      .execute();
    await startApp(new GroupsService(database, nextGeneratedCode));
  });

  afterEach(async () => {
    await app?.close();
    if (database) {
      await cleanDatabase();
      await database.destroy();
    }
  });

  function nextGeneratedCode() {
    return `CODE000${++nextCode}`;
  }

  async function cleanDatabase() {
    await database
      .deleteFrom('groupMembership')
      .where('userId', 'in', userIds)
      .execute();
    await database
      .deleteFrom('group')
      .where('creatorId', 'in', userIds)
      .execute();
    await database.deleteFrom('user').where('id', 'in', userIds).execute();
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

  postgresIt(
    'creates an authenticated group with an owner membership and weekly default',
    async () => {
      // FR-G02, FR-G03, BR-04 scenario 1: server-owned code, owner and period.
      const response = await request(userIds[0], 'POST', { name: '  Casa  ' });
      expect(response.status).toBe(201);
      await expect(response.json()).resolves.toMatchObject({
        id: expect.any(String),
        name: 'Casa',
        code: 'CODE0001',
        periodType: 'weekly',
      });
      const membership = await database
        .selectFrom('groupMembership')
        .selectAll()
        .where('userId', '=', userIds[0])
        .executeTakeFirstOrThrow();
      expect(membership.role).toBe('owner');
    },
  );

  postgresIt(
    'retries a real 23505 group-code violation and persists only the successful transaction',
    async () => {
      // FR-G03, D-51: PostgreSQL uniqueness retries with a freshly generated code.
      await database
        .insertInto('group')
        .values({
          id: 'existing-collision-group',
          name: 'Existing',
          code: 'CODE0001',
          creatorId: userIds[0],
          periodType: 'weekly',
        })
        .execute();

      const response = await request(userIds[0], 'POST', { name: 'Casa' });

      expect(response.status).toBe(201);
      await expect(response.json()).resolves.toMatchObject({
        code: 'CODE0002',
      });
      const created = await database
        .selectFrom('group')
        .selectAll()
        .where('name', '=', 'Casa')
        .execute();
      expect(created).toHaveLength(1);
      expect(
        await database
          .selectFrom('groupMembership')
          .selectAll()
          .where('groupId', '=', created[0].id)
          .execute(),
      ).toHaveLength(1);
    },
  );

  postgresIt(
    'exposes real PostgreSQL 23505 and 23514 constraint violations',
    async () => {
      // FR-G03, D-51: the database enforces code uniqueness and period validity.
      const group = {
        id: 'constraint-group',
        name: 'Constraints',
        code: 'CONSTRAIN',
        creatorId: userIds[0],
        periodType: 'weekly' as const,
      };
      await database.insertInto('group').values(group).execute();

      await expect(
        database
          .insertInto('group')
          .values({ ...group, id: 'duplicate-code', name: 'Duplicate' })
          .execute(),
      ).rejects.toMatchObject({ code: '23505' });
      await expect(
        database
          .insertInto('group')
          .values({
            ...group,
            id: 'invalid-period',
            code: 'PERIOD001',
            periodType: 'yearly' as never,
          })
          .execute(),
      ).rejects.toMatchObject({ code: '23514' });
    },
  );

  postgresIt(
    'rolls back the group on a real membership FK failure',
    async () => {
      // FR-G02, D-51: a PostgreSQL membership FK failure rolls back the group row.
      const groupName = 'Rollback Casa';
      const failingDatabase = {
        ...database,
        transaction: () => ({
          execute: (callback: (transaction: never) => Promise<unknown>) =>
            database.transaction().execute(async (transaction) =>
              callback({
                insertInto: (table: 'group' | 'groupMembership') => {
                  const insert = transaction.insertInto(table);
                  if (table !== 'groupMembership') return insert;
                  return {
                    ...insert,
                    values: (value: Record<string, unknown>) =>
                      insert.values({ ...value, userId: userIds[2] } as never),
                  };
                },
              } as never),
            ),
        }),
      } as unknown as Kysely<AppDatabase>;

      await app?.close();
      await startApp(new GroupsService(failingDatabase, nextGeneratedCode));
      const response = await request(userIds[0], 'POST', { name: groupName });

      expect(response.status).toBe(500);
      expect(
        await database
          .selectFrom('group')
          .selectAll()
          .where('name', '=', groupName)
          .execute(),
      ).toHaveLength(0);
    },
  );

  postgresIt.each([
    {},
    { name: '' },
    { name: 'Casa', code: 'CLIENT' },
    { name: 'Casa', creatorId: userIds[1] },
    { name: 'Casa', periodType: 'daily' },
  ])('rejects invalid or client-controlled fields: %p', async (body) => {
    // FR-G03, BR-04: clients cannot provide persisted server-controlled fields.
    const response = await request(userIds[0], 'POST', body);
    expect(response.status).toBe(400);
  });

  postgresIt('rejects unauthenticated requests', async () => {
    const get = await fetch(`${url}/api/groups`);
    const post = await fetch(`${url}/api/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Casa' }),
    });
    expect(get.status).toBe(401);
    expect(post.status).toBe(401);
  });

  postgresIt(
    'lists two created groups and a seeded membership only for their user',
    async () => {
      // FR-G02 scenario 1b and Q-04: membership, not creator id, filters the list.
      expect((await request(userIds[0], 'POST', { name: 'Casa' })).status).toBe(
        201,
      );
      expect(
        (await request(userIds[0], 'POST', { name: 'Verano' })).status,
      ).toBe(201);
      await database
        .insertInto('group')
        .values({
          id: 'seeded-group',
          name: 'Familia de Ana',
          code: 'SEEDED01',
          creatorId: userIds[1],
          periodType: 'weekly',
        })
        .execute();
      await database
        .insertInto('groupMembership')
        .values([
          {
            id: 'seeded-membership-user-1',
            userId: userIds[0],
            groupId: 'seeded-group',
            role: 'admin',
          },
          {
            id: 'seeded-membership-user-2',
            userId: userIds[1],
            groupId: 'seeded-group',
            role: 'owner',
          },
        ])
        .execute();
      expect(
        (await request(userIds[1], 'POST', { name: 'Privado' })).status,
      ).toBe(201);

      const own = (await (await request(userIds[0])).json()) as Array<{
        name: string;
      }>;
      const other = (await (await request(userIds[1])).json()) as Array<{
        name: string;
      }>;
      expect(own.map((group) => group.name)).toEqual([
        'Casa',
        'Verano',
        'Familia de Ana',
      ]);
      expect(other.map((group) => group.name)).toEqual([
        'Familia de Ana',
        'Privado',
      ]);
      expect(JSON.stringify(own)).not.toContain('Privado');
    },
  );
});
