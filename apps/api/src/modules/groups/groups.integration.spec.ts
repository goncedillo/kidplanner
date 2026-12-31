import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import { AuthGuard } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import { GroupsController } from './groups.controller';
import { GroupsRepository } from './groups.repository';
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

function postgresPool() {
  if (!postgresUrl) {
    throw new Error(
      'TEST_DATABASE_URL is required for PostgreSQL-backed group tests',
    );
  }
  return new Pool({ connectionString: postgresUrl });
}

describe('groups HTTP integration', () => {
  let app: INestApplication | undefined;
  let url: string;
  let pool: Pool;
  let nextCode: number;

  beforeEach(async () => {
    pool = postgresPool();
    nextCode = 0;
    await cleanDatabase();
    await pool.query(
      `INSERT INTO "user" (id, name, email, "emailVerified")
       SELECT id, name, email, false
       FROM UNNEST($1::text[], $2::text[], $3::text[]) AS users(id, name, email)`,
      [
        userIds.slice(0, 2),
        userIds.slice(0, 2).map((_, index) => `Groups Test ${index + 1}`),
        userIds.slice(0, 2).map((id) => `${id}@example.test`),
      ],
    );
    await startApp(
      new GroupsService(new GroupsRepository(pool), nextGeneratedCode),
    );
  });

  afterEach(async () => {
    await app?.close();
    if (pool) {
      await cleanDatabase();
      await pool.end();
    }
  });

  function nextGeneratedCode() {
    return `CODE000${++nextCode}`;
  }

  async function cleanDatabase() {
    await pool.query(`DELETE FROM "groupMembership" WHERE "userId" = ANY($1)`, [
      userIds,
    ]);
    await pool.query(`DELETE FROM "group" WHERE "creatorId" = ANY($1)`, [
      userIds,
    ]);
    await pool.query(`DELETE FROM "user" WHERE id = ANY($1)`, [userIds]);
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
      const membership = await pool.query(
        `SELECT role FROM "groupMembership" WHERE "userId" = $1`,
        [userIds[0]],
      );
      expect(membership.rows[0].role).toBe('owner');
    },
  );

  postgresIt(
    'retries a real 23505 group-code violation and persists only the successful transaction',
    async () => {
      // FR-G03, D-51: PostgreSQL uniqueness retries with a freshly generated code.
      await pool.query(
        `INSERT INTO "group" (id, name, code, "creatorId", "periodType")
         VALUES ($1, $2, $3, $4, 'weekly')`,
        ['existing-collision-group', 'Existing', 'CODE0001', userIds[0]],
      );

      const response = await request(userIds[0], 'POST', { name: 'Casa' });

      expect(response.status).toBe(201);
      await expect(response.json()).resolves.toMatchObject({
        code: 'CODE0002',
      });
      const created = await pool.query(
        `SELECT id FROM "group" WHERE name = $1`,
        ['Casa'],
      );
      expect(created.rows).toHaveLength(1);
      const memberships = await pool.query(
        `SELECT id FROM "groupMembership" WHERE "groupId" = $1`,
        [created.rows[0].id],
      );
      expect(memberships.rows).toHaveLength(1);
    },
  );

  postgresIt(
    'exposes real PostgreSQL 23505 and 23514 constraint violations',
    async () => {
      // FR-G03, D-51: the database enforces code uniqueness and period validity.
      const values = [
        'constraint-group',
        'Constraints',
        'CONSTRAIN',
        userIds[0],
        'weekly',
      ];
      await pool.query(
        `INSERT INTO "group" (id, name, code, "creatorId", "periodType")
         VALUES ($1, $2, $3, $4, $5)`,
        values,
      );

      await expect(
        pool.query(
          `INSERT INTO "group" (id, name, code, "creatorId", "periodType")
           VALUES ($1, $2, $3, $4, $5)`,
          ['duplicate-code', 'Duplicate', 'CONSTRAIN', userIds[0], 'weekly'],
        ),
      ).rejects.toMatchObject({ code: '23505' });
      await expect(
        pool.query(
          `INSERT INTO "group" (id, name, code, "creatorId", "periodType")
           VALUES ($1, $2, $3, $4, $5)`,
          ['invalid-period', 'Constraints', 'PERIOD001', userIds[0], 'yearly'],
        ),
      ).rejects.toMatchObject({ code: '23514' });
    },
  );

  postgresIt(
    'rolls back the group on a real membership FK failure',
    async () => {
      // FR-G02, D-51: a PostgreSQL membership trigger failure rolls back the group row.
      const groupName = 'Rollback Casa';
      await pool.query(
        `DROP TRIGGER IF EXISTS fail_group_membership_insert_trigger ON "groupMembership"`,
      );
      await pool.query(
        `DROP FUNCTION IF EXISTS fail_group_membership_insert()`,
      );
      try {
        await pool.query(
          `CREATE OR REPLACE FUNCTION fail_group_membership_insert()
           RETURNS trigger AS $$
           BEGIN
             RAISE EXCEPTION 'forced membership failure';
           END;
           $$ LANGUAGE plpgsql`,
        );
        await pool.query(
          `CREATE TRIGGER fail_group_membership_insert_trigger
           BEFORE INSERT ON "groupMembership"
           FOR EACH ROW EXECUTE FUNCTION fail_group_membership_insert()`,
        );
        const response = await request(userIds[0], 'POST', { name: groupName });
        expect(response.status).toBe(500);
      } finally {
        await pool.query(
          `DROP TRIGGER IF EXISTS fail_group_membership_insert_trigger ON "groupMembership"`,
        );
        await pool.query(
          `DROP FUNCTION IF EXISTS fail_group_membership_insert()`,
        );
      }
      const groups = await pool.query(
        `SELECT id FROM "group" WHERE name = $1`,
        [groupName],
      );
      expect(groups.rows).toHaveLength(0);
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
      await pool.query(
        `INSERT INTO "group" (id, name, code, "creatorId", "periodType")
         VALUES ($1, $2, $3, $4, 'weekly')`,
        ['seeded-group', 'Familia de Ana', 'SEEDED01', userIds[1]],
      );
      await pool.query(
        `INSERT INTO "groupMembership" (id, "userId", "groupId", role)
         VALUES ($1, $2, $3, 'admin'), ($4, $5, $3, 'owner')`,
        [
          'seeded-membership-user-1',
          userIds[0],
          'seeded-group',
          'seeded-membership-user-2',
          userIds[1],
        ],
      );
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
