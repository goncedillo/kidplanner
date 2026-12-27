import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthGuard } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import { GroupsController } from './groups.controller';
import { GROUP_CODE_GENERATOR, GroupsService } from './groups.service';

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
        values(value: never) {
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
                  });
                }
                groups.push(group);
                return group;
              },
            }),
            execute: async () => {
              if (table === 'groupMembership') memberships.push(value);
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
      execute: async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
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

describe('groups HTTP integration', () => {
  let app: INestApplication;
  let url: string;
  let database: ReturnType<typeof memoryDatabase>;
  let nextCode: number;

  beforeEach(async () => {
    database = memoryDatabase();
    nextCode = 0;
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
        GroupsService,
        AuthGuard,
        { provide: AuthService, useValue: auth },
        {
          provide: GROUP_CODE_GENERATOR,
          useValue: () => `CODE000${++nextCode}`,
        },
      ],
    })
      .overrideProvider(GroupsService)
      .useFactory({
        factory: () =>
          new GroupsService(database as never, () => `CODE000${++nextCode}`),
      })
      .compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0);
    url = await app.getUrl();
  });

  afterEach(async () => app?.close());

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

    const own = await (await request('user-1')).json();
    const other = await (await request('user-2')).json();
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
