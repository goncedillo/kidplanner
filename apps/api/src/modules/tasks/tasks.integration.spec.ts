import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import { AuthGuard } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import { TasksController } from './tasks.controller';
import { TasksRepository } from './tasks.repository';
import { TasksService } from './tasks.service';

const postgresUrl = process.env.TEST_DATABASE_URL;
const userIds = ['tasks-user-1', 'tasks-user-2'];
const groupIds = ['tasks-group-1', 'tasks-group-2'];

if (!postgresUrl && process.env.CI) {
  throw new Error(
    'TEST_DATABASE_URL is required for PostgreSQL task tests in CI',
  );
}
const postgresIt = postgresUrl ? it : it.skip;

describe('tasks HTTP integration', () => {
  let app: INestApplication;
  let url: string;
  let pool: Pool;

  beforeEach(async () => {
    if (!postgresUrl) throw new Error('TEST_DATABASE_URL is required');
    pool = new Pool({ connectionString: postgresUrl });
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
      controllers: [TasksController],
      providers: [
        AuthGuard,
        { provide: AuthService, useValue: auth },
        {
          provide: TasksService,
          useValue: new TasksService(new TasksRepository(pool)),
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
       VALUES ($1, 'Task Test 1', $3, false), ($2, 'Task Test 2', $4, false)`,
      [
        userIds[0],
        userIds[1],
        `${userIds[0]}@example.test`,
        `${userIds[1]}@example.test`,
      ],
    );
    await pool.query(
      `INSERT INTO "group" (id, name, code, "creatorId") VALUES
       ($1, 'Task Group 1', 'TASKGRP1', $3),
       ($2, 'Task Group 2', 'TASKGRP2', $4)`,
      [groupIds[0], groupIds[1], userIds[0], userIds[1]],
    );
    await pool.query(
      `INSERT INTO "groupMembership" (id, "userId", "groupId", role) VALUES
       ('tasks-membership-1', $1, $3, 'owner'),
       ('tasks-membership-2', $2, $4, 'owner')`,
      [userIds[0], userIds[1], groupIds[0], groupIds[1]],
    );
    await pool.query(
      `INSERT INTO child (id, "groupId", name, "loginCodeHash") VALUES
       ('tasks-child-1', $1, 'Ana', 'tasks-hash-1'),
       ('tasks-child-2', $1, 'Luis', 'tasks-hash-2'),
       ('tasks-foreign-child', $2, 'Marta', 'tasks-hash-3')`,
      groupIds,
    );
  }

  async function cleanDatabase() {
    await pool.query(`DELETE FROM task WHERE "groupId" = ANY($1)`, [groupIds]);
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

  async function createTask(title = 'Tidy room', kind = 'simple') {
    const response = await request(`${groupIds[0]}/tasks`, userIds[0], 'POST', {
      title,
      kind,
    });
    expect(response.status).toBe(201);
    return (await response.json()) as {
      id: string;
      title: string;
      kind: string;
    };
  }

  postgresIt(
    'creates, lists, updates and deletes a group-scoped catalogue',
    async () => {
      const first = await createTask('  Tidy room  ');
      const second = await createTask('Read', 'multi');
      expect(first).toMatchObject({ title: 'Tidy room', kind: 'simple' });

      const listed = await request(`${groupIds[0]}/tasks`);
      await expect(listed.json()).resolves.toEqual([
        expect.objectContaining({ id: first.id }),
        expect.objectContaining({ id: second.id }),
      ]);
      const updated = await request(
        `${groupIds[0]}/tasks/${first.id}`,
        userIds[0],
        'PATCH',
        { title: 'Tidy bedroom', kind: 'simple' },
      );
      expect(updated.status).toBe(200);
      await expect(updated.json()).resolves.toMatchObject({
        title: 'Tidy bedroom',
      });

      const deleted = await request(
        `${groupIds[0]}/tasks/${first.id}`,
        userIds[0],
        'DELETE',
      );
      expect(deleted.status).toBe(204);
      expect(
        (
          await request(
            `${groupIds[0]}/tasks/${first.id}`,
            userIds[0],
            'DELETE',
          )
        ).status,
      ).toBe(404);
    },
  );

  postgresIt(
    'isolates groups and returns 404 for foreign or unknown resources',
    async () => {
      const foreign = await request(
        `${groupIds[1]}/tasks`,
        userIds[1],
        'POST',
        { title: 'Foreign task', kind: 'simple' },
      );
      const foreignTask = (await foreign.json()) as { id: string };
      const attempts = [
        request(`${groupIds[1]}/tasks`),
        request(`${groupIds[0]}/tasks/${foreignTask.id}`, userIds[0], 'PATCH', {
          title: 'Hack',
          kind: 'simple',
        }),
        request(
          `${groupIds[0]}/children/tasks-foreign-child/tasks`,
          userIds[0],
        ),
        request(`${groupIds[0]}/children/missing/tasks`, userIds[0]),
        request(
          `${groupIds[0]}/children/tasks-child-1/tasks/${foreignTask.id}`,
          userIds[0],
          'PUT',
          {
            requiredCount: 2,
          },
        ),
      ];
      for (const response of await Promise.all(attempts))
        expect(response.status).toBe(404);
    },
  );

  postgresIt('requires strict known fields and bounded values', async () => {
    const invalidTasks = [
      {},
      { title: '', kind: 'simple' },
      { title: 'Task', kind: 'other' },
      { title: 'Task', kind: 'simple', completed: true },
    ];
    for (const body of invalidTasks) {
      expect(
        (await request(`${groupIds[0]}/tasks`, userIds[0], 'POST', body))
          .status,
      ).toBe(400);
    }
    const task = await createTask('Count', 'multi');
    for (const requiredCount of [0, -1, 1.5, 2_147_483_648, '2']) {
      const response = await request(
        `${groupIds[0]}/children/tasks-child-1/tasks/${task.id}`,
        userIds[0],
        'PUT',
        { requiredCount },
      );
      expect(response.status).toBe(400);
    }
    expect(
      (
        await request(
          `${groupIds[0]}/children/tasks-child-1/tasks/${task.id}`,
          userIds[0],
          'PUT',
          { requiredCount: 2, status: 'done' },
        )
      ).status,
    ).toBe(400);
  });

  postgresIt(
    'upserts per-child multi counts and always lists pending assignments',
    async () => {
      const task = await createTask('Read', 'multi');
      const path1 = `${groupIds[0]}/children/tasks-child-1/tasks/${task.id}`;
      const path2 = `${groupIds[0]}/children/tasks-child-2/tasks/${task.id}`;
      expect(
        (await request(path1, userIds[0], 'PUT', { requiredCount: 2 })).status,
      ).toBe(200);
      expect(
        (await request(path2, userIds[0], 'PUT', { requiredCount: 5 })).status,
      ).toBe(200);
      expect(
        (await request(path1, userIds[0], 'PUT', { requiredCount: 3 })).status,
      ).toBe(200);

      const rows = await pool.query(
        `SELECT "taskId", "childId", "requiredCount" FROM task_assignment_draft ORDER BY "childId"`,
      );
      expect(rows.rows).toEqual([
        { taskId: task.id, childId: 'tasks-child-1', requiredCount: 3 },
        { taskId: task.id, childId: 'tasks-child-2', requiredCount: 5 },
      ]);
      await expect(
        (await request(`${groupIds[0]}/children/tasks-child-1/tasks`)).json(),
      ).resolves.toEqual([
        {
          id: task.id,
          title: 'Read',
          kind: 'multi',
          requiredCount: 3,
          status: 'pending',
        },
      ]);
      // FR-T04, D-53: no completion status is accepted or stored in slice 1.
      const columns = await pool.query(
        `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'task_assignment_draft' AND column_name = 'status'`,
      );
      expect(columns.rows).toHaveLength(0);
    },
  );

  postgresIt('forces simple tasks to one and unassigns them', async () => {
    const task = await createTask();
    const path = `${groupIds[0]}/children/tasks-child-1/tasks/${task.id}`;
    expect(
      (await request(path, userIds[0], 'PUT', { requiredCount: 99 })).status,
    ).toBe(400);
    const assigned = await request(path, userIds[0], 'PUT', {
      requiredCount: 1,
    });
    expect(assigned.status).toBe(200);
    await expect(assigned.json()).resolves.toMatchObject({ requiredCount: 1 });
    // FR-T02, BR-02: a simple task is one indivisible unit and requires count 1.
    expect((await request(path, userIds[0], 'DELETE')).status).toBe(204);
    expect((await request(path, userIds[0], 'DELETE')).status).toBe(404);
  });

  postgresIt(
    'rejects simple draft counts other than one in PostgreSQL',
    async () => {
      const task = await createTask('Database simple', 'simple');
      // FR-T02, BR-02: simple means exactly one even when bypassing the service.
      await expect(
        pool.query(
          `INSERT INTO task_assignment_draft
           (id, "groupId", "taskId", kind, "childId", "requiredCount")
         VALUES ('invalid-simple-draft', $1, $2, 'simple', 'tasks-child-1', 3)`,
          [groupIds[0], task.id],
        ),
      ).rejects.toMatchObject({ code: '23514' });
    },
  );

  postgresIt('returns 409 when changing kind with drafts', async () => {
    const task = await createTask('Read', 'simple');
    await request(
      `${groupIds[0]}/children/tasks-child-1/tasks/${task.id}`,
      userIds[0],
      'PUT',
      { requiredCount: 1 },
    );
    const response = await request(
      `${groupIds[0]}/tasks/${task.id}`,
      userIds[0],
      'PATCH',
      { title: 'Read', kind: 'multi' },
    );
    expect(response.status).toBe(409);
    const stored = await pool.query(`SELECT kind FROM task WHERE id = $1`, [
      task.id,
    ]);
    expect(stored.rows[0].kind).toBe('simple');
  });

  async function waitForBlockedQuery(clientPid: number) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const activity = await pool.query<{ blocked: boolean }>(
        `SELECT EXISTS (
           SELECT 1 FROM pg_stat_activity
           WHERE $1 = ANY(pg_blocking_pids(pid))
         ) AS blocked`,
        [clientPid],
      );
      if (activity.rows[0].blocked) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error(`No query was blocked by client ${clientPid}`);
  }

  postgresIt(
    'serializes a kind change and first assignment in either lock order',
    async () => {
      const kindFirst = await createTask('Concurrent kind first', 'simple');
      const kindHolder = await pool.connect();
      let assignment: ReturnType<typeof request> | undefined;
      try {
        await kindHolder.query('BEGIN');
        const held = await kindHolder.query<{ pid: number }>(
          `SELECT pg_backend_pid() AS pid FROM task
           WHERE id = $1 FOR UPDATE`,
          [kindFirst.id],
        );
        assignment = request(
          `${groupIds[0]}/children/tasks-child-1/tasks/${kindFirst.id}`,
          userIds[0],
          'PUT',
          { requiredCount: 1 },
        );
        void assignment.catch(() => undefined);
        await waitForBlockedQuery(held.rows[0].pid);
        await kindHolder.query(
          `UPDATE task SET kind = 'multi', "updatedAt" = now() WHERE id = $1`,
          [kindFirst.id],
        );
        await kindHolder.query('COMMIT');
        expect((await assignment).status).toBe(200);
      } finally {
        await kindHolder.query('ROLLBACK').catch(() => undefined);
        kindHolder.release();
        await assignment?.catch(() => undefined);
      }
      expect(
        (
          await request(
            `${groupIds[0]}/tasks/${kindFirst.id}`,
            userIds[0],
            'PATCH',
            { title: 'Concurrent kind first', kind: 'multi' },
          )
        ).status,
      ).toBe(200);

      const assignmentFirst = await createTask(
        'Concurrent assignment first',
        'simple',
      );
      const assignmentPath = `${groupIds[0]}/children/tasks-child-1/tasks/${assignmentFirst.id}`;
      const assignmentHolder = await pool.connect();
      let update: ReturnType<typeof request> | undefined;
      try {
        await assignmentHolder.query('BEGIN');
        const held = await assignmentHolder.query<{ pid: number }>(
          `SELECT pg_backend_pid() AS pid FROM task
           WHERE id = $1 FOR UPDATE`,
          [assignmentFirst.id],
        );
        update = request(
          `${groupIds[0]}/tasks/${assignmentFirst.id}`,
          userIds[0],
          'PATCH',
          { title: 'Concurrent assignment first', kind: 'multi' },
        );
        void update.catch(() => undefined);
        await waitForBlockedQuery(held.rows[0].pid);
        // The held transaction represents the assignment acquiring the lock first.
        await assignmentHolder.query(
          `INSERT INTO task_assignment_draft
             (id, "groupId", "taskId", kind, "childId", "requiredCount")
           VALUES ($1, $2, $3, 'simple', $4, 1)`,
          ['held-assignment', groupIds[0], assignmentFirst.id, 'tasks-child-1'],
        );
        await assignmentHolder.query('COMMIT');
        expect((await update).status).toBe(409);
      } finally {
        await assignmentHolder.query('ROLLBACK').catch(() => undefined);
        assignmentHolder.release();
        await update?.catch(() => undefined);
      }
      // FR-T02, D-53: explicit lock order leaves a consistent state in both races.
      const stored = await pool.query(
        `SELECT t.kind, count(d.id)::int AS drafts
       FROM task t LEFT JOIN task_assignment_draft d ON d."taskId" = t.id
       WHERE t.id = ANY($1) GROUP BY t.id, t.kind ORDER BY t.title`,
        [[kindFirst.id, assignmentFirst.id]],
      );
      expect(stored.rows).toEqual([
        { kind: 'simple', drafts: 1 },
        { kind: 'multi', drafts: 1 },
      ]);
      expect(
        (
          await request(assignmentPath, userIds[0], 'PUT', {
            requiredCount: 1,
          })
        ).status,
      ).toBe(200);
    },
  );

  postgresIt(
    'enforces uniqueness, same-group references and cascades in PostgreSQL',
    async () => {
      const task = await createTask('DB rules', 'multi');
      const duplicate = () =>
        pool.query(
          `INSERT INTO task_assignment_draft
       (id, "groupId", "taskId", kind, "childId", "requiredCount")
       VALUES ($1, $2, $3, 'multi', 'tasks-child-1', 2)`,
          [`draft-${Date.now()}-${Math.random()}`, groupIds[0], task.id],
        );
      await duplicate();
      await expect(duplicate()).rejects.toMatchObject({ code: '23505' });
      await expect(
        pool.query(
          `INSERT INTO task_assignment_draft
       (id, "groupId", "taskId", kind, "childId", "requiredCount")
       VALUES ('cross-draft', $1, $2, 'multi', 'tasks-foreign-child', 2)`,
          [groupIds[0], task.id],
        ),
      ).rejects.toMatchObject({ code: '23503' });
      const foreignTask = await pool.query<{ id: string }>(
        `INSERT INTO task (id, "groupId", title, kind)
         VALUES ('cross-task', $1, 'Foreign task', 'multi') RETURNING id`,
        [groupIds[1]],
      );
      await expect(
        pool.query(
          `INSERT INTO task_assignment_draft
             (id, "groupId", "taskId", kind, "childId", "requiredCount")
           VALUES ('cross-task-draft', $1, $2, 'multi', 'tasks-child-2', 2)`,
          [groupIds[0], foreignTask.rows[0].id],
        ),
      ).rejects.toMatchObject({ code: '23503' });
      await pool.query(`DELETE FROM task WHERE id = $1`, [task.id]);
      expect(
        (
          await pool.query(
            `SELECT 1 FROM task_assignment_draft WHERE "taskId" = $1`,
            [task.id],
          )
        ).rowCount,
      ).toBe(0);
      const second = await createTask('Group cascade');
      await request(
        `${groupIds[0]}/children/tasks-child-1/tasks/${second.id}`,
        userIds[0],
        'PUT',
        { requiredCount: 1 },
      );
      await pool.query(`DELETE FROM child WHERE id = 'tasks-child-1'`);
      expect(
        (
          await pool.query(
            `SELECT 1 FROM task_assignment_draft WHERE "childId" = 'tasks-child-1'`,
          )
        ).rowCount,
      ).toBe(0);
      const groupTask = await createTask('Group cascade task', 'multi');
      await request(
        `${groupIds[0]}/children/tasks-child-2/tasks/${groupTask.id}`,
        userIds[0],
        'PUT',
        { requiredCount: 2 },
      );
      await pool.query(`DELETE FROM "group" WHERE id = $1`, [groupIds[0]]);
      expect(
        (
          await pool.query(`SELECT 1 FROM task WHERE "groupId" = $1`, [
            groupIds[0],
          ])
        ).rowCount,
      ).toBe(0);
      expect(
        (
          await pool.query(
            `SELECT 1 FROM task_assignment_draft WHERE "groupId" = $1`,
            [groupIds[0]],
          )
        ).rowCount,
      ).toBe(0);
    },
  );

  postgresIt('requires an admin session for every endpoint', async () => {
    const responses = await Promise.all([
      fetch(`${url}/api/groups/${groupIds[0]}/tasks`),
      fetch(`${url}/api/groups/${groupIds[0]}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Task', kind: 'simple' }),
      }),
      fetch(`${url}/api/groups/${groupIds[0]}/children/tasks-child-1/tasks`),
    ]);
    for (const response of responses) expect(response.status).toBe(401);
  });
});
