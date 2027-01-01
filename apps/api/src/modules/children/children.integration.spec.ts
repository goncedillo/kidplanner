import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHash } from 'node:crypto';
import { Pool } from 'pg';
import { AuthGuard } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import { ChildrenController } from './children.controller';
import { ChildrenRepository } from './children.repository';
import { ChildrenService } from './children.service';

const postgresUrl = process.env.TEST_DATABASE_URL;
const userIds = ['children-user-1', 'children-user-2'];
const groupIds = ['children-group-1', 'children-group-2'];

if (!postgresUrl && process.env.CI) {
  throw new Error(
    'TEST_DATABASE_URL is required for PostgreSQL child tests in CI',
  );
}
const postgresIt = postgresUrl ? it : it.skip;

function hash(code: string) {
  return createHash('sha256').update(code.replace(/-/g, '')).digest('hex');
}

describe('children HTTP integration', () => {
  let app: INestApplication;
  let url: string;
  let pool: Pool;
  let nextCode = 0;

  beforeEach(async () => {
    if (!postgresUrl) throw new Error('TEST_DATABASE_URL is required');
    pool = new Pool({ connectionString: postgresUrl });
    nextCode = 0;
    await cleanDatabase();
    await seedDatabase();
    const auth = {
      getSession: jest.fn(async (headers: Headers) => {
        const token = headers.get('authorization');
        return token === `Bearer ${userIds[0]}` ||
          token === `Bearer ${userIds[1]}`
          ? { session: { id: 'session' }, user: { id: token.slice(7) } }
          : null;
      }),
    };
    const module = await Test.createTestingModule({
      controllers: [ChildrenController],
      providers: [
        AuthGuard,
        { provide: AuthService, useValue: auth },
        {
          provide: ChildrenService,
          useValue: new ChildrenService(
            new ChildrenRepository(pool),
            () => `${String(++nextCode).padStart(4, '0')}-0000-0000`,
          ),
        },
      ],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0);
    url = await app.getUrl();
  });

  afterEach(async () => {
    await app?.close();
    if (pool) {
      await cleanDatabase();
      await pool.end();
    }
  });

  async function seedDatabase() {
    await pool.query(
      `INSERT INTO "user" (id, name, email, "emailVerified")
       SELECT id, name, email, false
       FROM UNNEST($1::text[], $2::text[]) AS u(id, email)
       CROSS JOIN LATERAL (SELECT 'Child Test'::text AS name)`,
      [userIds, userIds.map((id) => `${id}@example.test`)],
    );
    await pool.query(
      `INSERT INTO "group" (id, name, code, "creatorId") VALUES
       ($1, 'Group 1', 'CHILDGRP1', $3),
       ($2, 'Group 2', 'CHILDGRP2', $4)`,
      [groupIds[0], groupIds[1], userIds[0], userIds[1]],
    );
    await pool.query(
      `INSERT INTO "groupMembership" (id, "userId", "groupId", role) VALUES
       ('children-membership-1', $1, $3, 'owner'),
       ('children-membership-2', $2, $4, 'owner')`,
      [userIds[0], userIds[1], groupIds[0], groupIds[1]],
    );
  }

  async function cleanDatabase() {
    await pool.query(`DELETE FROM child WHERE "groupId" = ANY($1)`, [groupIds]);
    await pool.query(`DELETE FROM "groupMembership" WHERE "userId" = ANY($1)`, [
      userIds,
    ]);
    await pool.query(`DELETE FROM "group" WHERE "creatorId" = ANY($1)`, [
      userIds,
    ]);
    await pool.query(`DELETE FROM "user" WHERE id = ANY($1)`, [userIds]);
  }

  function request(
    path: string,
    user = userIds[0],
    method = 'GET',
    body?: unknown,
  ) {
    return fetch(`${url}/api/groups/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${user}`,
        'Content-Type': 'application/json',
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  postgresIt(
    'atomically creates three children, stores distinct hashes and reveals codes once',
    async () => {
      // FR-C01, FR-C02, BR-05 scenario 1 and 2.
      const response = await request(
        `${groupIds[0]}/children`,
        userIds[0],
        'POST',
        { names: [' Ana ', 'Luis', 'Marta'] },
      );
      expect(response.status).toBe(201);
      expect(response.headers.get('cache-control')).toBe('no-store');
      const created = (await response.json()) as Array<{
        id: string;
        name: string;
        code: string;
      }>;
      expect(created.map(({ name }) => name)).toEqual(['Ana', 'Luis', 'Marta']);
      expect(created.map(({ code }) => code)).toEqual([
        '0001-0000-0000',
        '0002-0000-0000',
        '0003-0000-0000',
      ]);
      expect(new Set(created.map(({ code }) => code)).size).toBe(3);

      const stored = await pool.query(
        `SELECT id, name, "loginCodeHash" FROM child WHERE "groupId" = $1 ORDER BY id`,
        [groupIds[0]],
      );
      expect(stored.rows.map((row) => row.loginCodeHash)).toEqual(
        expect.arrayContaining(created.map(({ code }) => hash(code))),
      );
      expect(JSON.stringify(stored.rows)).not.toContain('0001-0000-0000');
      const listed = await (await request(`${groupIds[0]}/children`)).json();
      expect(JSON.stringify(listed)).not.toMatch(/code|loginCodeHash/iu);
    },
  );

  postgresIt(
    'retries a real child hash collision without partial inserts',
    async () => {
      // FR-C02, D-10: only the named hash constraint triggers a bounded fresh transaction.
      await pool.query(
        `INSERT INTO child (id, "groupId", name, "loginCodeHash")
       VALUES ('collision-child', $1, 'Existing', $2)`,
        [groupIds[0], hash('000100000000')],
      );
      const response = await request(
        `${groupIds[0]}/children`,
        userIds[0],
        'POST',
        {
          names: ['Ana', 'Luis'],
        },
      );
      expect(response.status).toBe(201);
      await expect(response.json()).resolves.toEqual([
        expect.objectContaining({ name: 'Ana', code: '0003-0000-0000' }),
        expect.objectContaining({ name: 'Luis', code: '0004-0000-0000' }),
      ]);
      const rows = await pool.query(
        `SELECT name FROM child WHERE "groupId" = $1 AND name != 'Existing' ORDER BY name`,
        [groupIds[0]],
      );
      expect(rows.rows.map((row) => row.name)).toEqual(['Ana', 'Luis']);
    },
  );

  postgresIt(
    'rolls back the whole batch when a later insert fails',
    async () => {
      await pool.query(
        `DROP TRIGGER IF EXISTS fail_second_child_trigger ON child`,
      );
      await pool.query(`DROP FUNCTION IF EXISTS fail_second_child_insert()`);
      try {
        await pool.query(
          `CREATE FUNCTION fail_second_child_insert() RETURNS trigger AS $$
         BEGIN
           IF NEW.name = 'Luis' THEN RAISE EXCEPTION 'forced child failure'; END IF;
           RETURN NEW;
         END;
         $$ LANGUAGE plpgsql`,
        );
        await pool.query(
          `CREATE TRIGGER fail_second_child_trigger
         BEFORE INSERT ON child FOR EACH ROW EXECUTE FUNCTION fail_second_child_insert()`,
        );
        const response = await request(
          `${groupIds[0]}/children`,
          userIds[0],
          'POST',
          {
            names: ['Ana', 'Luis'],
          },
        );
        expect(response.status).toBe(500);
        const rows = await pool.query(
          `SELECT id FROM child WHERE "groupId" = $1`,
          [groupIds[0]],
        );
        expect(rows.rows).toHaveLength(0);
      } finally {
        await pool.query(
          `DROP TRIGGER IF EXISTS fail_second_child_trigger ON child`,
        );
        await pool.query(`DROP FUNCTION IF EXISTS fail_second_child_insert()`);
      }
    },
  );

  postgresIt(
    'isolates groups and cross-group child ids with identical not-found responses',
    async () => {
      const child = await pool.query(
        `INSERT INTO child (id, "groupId", name, "loginCodeHash")
       VALUES ('cross-group-child', $1, 'Private', $2) RETURNING id`,
        [groupIds[1], hash('999900000000')],
      );
      const inaccessible = await request(`${groupIds[1]}/children`);
      const crossId = await request(
        `${groupIds[0]}/children/${child.rows[0].id}`,
        userIds[0],
        'PATCH',
        { name: 'Hacked', age: null, periodAmount: null, currency: null },
      );
      const missingId = await request(
        `${groupIds[0]}/children/missing-child`,
        userIds[0],
        'PATCH',
        { name: 'Missing', age: null, periodAmount: null, currency: null },
      );
      expect(inaccessible.status).toBe(404);
      expect(crossId.status).toBe(404);
      expect(missingId.status).toBe(404);
      expect(await crossId.text()).toBe(await missingId.text());
    },
  );

  postgresIt(
    'allows the same name in different groups as distinct identities',
    async () => {
      const first = await request(
        `${groupIds[0]}/children`,
        userIds[0],
        'POST',
        {
          names: ['Ana'],
        },
      );
      const second = await request(
        `${groupIds[1]}/children`,
        userIds[1],
        'POST',
        {
          names: ['Ana'],
        },
      );
      expect(first.status).toBe(201);
      expect(second.status).toBe(201);
      const rows = await pool.query(
        `SELECT id, "groupId" FROM child WHERE name = 'Ana'`,
      );
      expect(rows.rows).toHaveLength(2);
      expect(new Set(rows.rows.map((row) => row.id)).size).toBe(2);
    },
  );

  postgresIt('deleting a group cascades to all child rows', async () => {
    // BR-07: group deletion removes all child data in the database cascade.
    const response = await request(
      `${groupIds[0]}/children`,
      userIds[0],
      'POST',
      { names: ['Ana', 'Luis'] },
    );
    expect(response.status).toBe(201);

    await pool.query(`DELETE FROM "group" WHERE id = $1`, [groupIds[0]]);

    const rows = await pool.query(`SELECT id FROM child WHERE "groupId" = $1`, [
      groupIds[0],
    ]);
    expect(rows.rows).toHaveLength(0);
  });

  postgresIt(
    'lists and edits profiles without exposing code or hash',
    async () => {
      await request(`${groupIds[0]}/children`, userIds[0], 'POST', {
        names: ['Ana'],
      });
      const original = (await (
        await request(`${groupIds[0]}/children`)
      ).json()) as Array<{ id: string }>;
      const patch = await request(
        `${groupIds[0]}/children/${original[0].id}`,
        userIds[0],
        'PATCH',
        {
          name: '  Ana María ',
          age: 10,
          periodAmount: '12.50',
          currency: 'money',
        },
      );
      expect(patch.status).toBe(200);
      await expect(patch.json()).resolves.toEqual(
        expect.objectContaining({
          name: 'Ana María',
          age: 10,
          periodAmount: '12.50',
          currency: 'money',
        }),
      );
      const list = await (await request(`${groupIds[0]}/children`)).json();
      expect(JSON.stringify(list)).not.toMatch(/code|loginCodeHash/iu);
    },
  );

  postgresIt.each([
    {},
    { names: [] },
    { names: [''] },
    { names: ['Ana'], code: 'client' },
  ])('rejects invalid creation: %p', async (body) => {
    const response = await request(
      `${groupIds[0]}/children`,
      userIds[0],
      'POST',
      body,
    );
    expect(response.status).toBe(400);
  });

  postgresIt('requires an admin session for all endpoints', async () => {
    const paths = [
      fetch(`${url}/api/groups/${groupIds[0]}/children`),
      fetch(`${url}/api/groups/${groupIds[0]}/children`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ names: ['Ana'] }),
      }),
      fetch(`${url}/api/groups/${groupIds[0]}/children/missing`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Ana',
          age: null,
          periodAmount: null,
          currency: null,
        }),
      }),
    ];
    for (const response of await Promise.all(paths))
      expect(response.status).toBe(401);
  });

  postgresIt(
    'regenerates a code: old hash is replaced, new code shown once, history kept',
    async () => {
      // FR-C04, BR-06, D-10
      const created = (await (
        await request(`${groupIds[0]}/children`, userIds[0], 'POST', {
          names: ['Ana'],
        })
      ).json()) as Array<{ id: string; code: string }>;
      const { id, code: oldCode } = created[0];
      await request(`${groupIds[0]}/children/${id}`, userIds[0], 'PATCH', {
        name: 'Ana',
        age: 9,
        periodAmount: '5.00',
        currency: 'coins',
      });
      const before = await pool.query(
        `SELECT "createdAt" FROM child WHERE id = $1`,
        [id],
      );

      const response = await request(
        `${groupIds[0]}/children/${id}/regenerate-code`,
        userIds[0],
        'POST',
      );
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('no-store');
      const body = (await response.json()) as Record<string, unknown>;
      expect(body.code).toBe('0002-0000-0000');
      expect(body.code).not.toBe(oldCode);
      expect(body).not.toHaveProperty('loginCodeHash');

      // This proves storage invalidation only; spec 009 asserts authentication failure.
      const oldMatch = await pool.query(
        `SELECT 1 FROM child WHERE "loginCodeHash" = $1`,
        [hash(oldCode)],
      );
      expect(oldMatch.rowCount).toBe(0);
      const newMatch = await pool.query(
        `SELECT id, age, "periodAmount"::text, "createdAt" FROM child WHERE "loginCodeHash" = $1`,
        [hash(body.code as string)],
      );
      expect(newMatch.rows).toEqual([
        {
          id,
          age: 9,
          periodAmount: '5.00',
          createdAt: before.rows[0].createdAt,
        },
      ]);
      const plaintext = await pool.query(
        `SELECT 1 FROM child WHERE "loginCodeHash" = $1`,
        [body.code],
      );
      expect(plaintext.rowCount).toBe(0);

      const listed = await (await request(`${groupIds[0]}/children`)).json();
      expect(JSON.stringify(listed)).not.toContain(body.code as string);
    },
  );

  postgresIt(
    'regenerate is not found across groups, for non-members and unknown ids, and keeps the code',
    async () => {
      // FR-C04, BR-06: same not-found response, no change to the stored hash.
      const [child] = (await (
        await request(`${groupIds[0]}/children`, userIds[0], 'POST', {
          names: ['Ana'],
        })
      ).json()) as Array<{ id: string; code: string }>;
      const attempts = [
        [`${groupIds[0]}/children/${child.id}/regenerate-code`, userIds[1]],
        [`${groupIds[1]}/children/${child.id}/regenerate-code`, userIds[1]],
        [`${groupIds[1]}/children/${child.id}/regenerate-code`, userIds[0]],
        [`${groupIds[0]}/children/missing/regenerate-code`, userIds[0]],
      ];
      for (const [path, user] of attempts) {
        const response = await request(path, user, 'POST');
        expect(response.status).toBe(404);
      }
      const unauthenticated = await fetch(
        `${url}/api/groups/${groupIds[0]}/children/${child.id}/regenerate-code`,
        { method: 'POST' },
      );
      expect(unauthenticated.status).toBe(401);
      const stored = await pool.query(
        `SELECT "loginCodeHash" FROM child WHERE id = $1`,
        [child.id],
      );
      expect(stored.rows[0].loginCodeHash).toBe(hash(child.code));
    },
  );

  postgresIt('retries a real hash collision when regenerating', async () => {
    // FR-C04, D-10: collision with another child's hash retries with a fresh code.
    const [child] = (await (
      await request(`${groupIds[0]}/children`, userIds[0], 'POST', {
        names: ['Ana'],
      })
    ).json()) as Array<{ id: string }>;
    await pool.query(
      `INSERT INTO child (id, "groupId", name, "loginCodeHash")
         VALUES ('regen-collision', $1, 'Other', $2)`,
      [groupIds[0], hash('000200000000')],
    );
    const response = await request(
      `${groupIds[0]}/children/${child.id}/regenerate-code`,
      userIds[0],
      'POST',
    );
    expect(response.status).toBe(200);
    expect(((await response.json()) as { code: string }).code).toBe(
      '0003-0000-0000',
    );
  });
});
