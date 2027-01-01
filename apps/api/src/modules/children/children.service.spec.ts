import { jest } from '@jest/globals';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CHILD_CODE_HASH_UNIQUE_CONSTRAINT } from './children.repository';
import { ChildrenService } from './children.service';

function profile(name = 'Ana') {
  return {
    id: 'child-1',
    groupId: 'group-1',
    name,
    age: null,
    periodAmount: null,
    currency: null,
    createdAt: new Date('2026-12-30T00:00:00Z'),
    updatedAt: new Date('2026-12-30T00:00:00Z'),
  };
}

function repositoryDouble(
  options: { member?: boolean; failures?: unknown[] } = {},
) {
  const failures = [...(options.failures ?? [])];
  const records: unknown[] = [];
  const repository = {
    isGroupMember: jest.fn(async () => options.member ?? true),
    createBatch: jest.fn(
      async (_group: string, _user: string, input: unknown[]) => {
        const failure = failures.shift();
        if (failure) throw failure;
        records.push(...input);
        return input.map((_, index) => profile(`Child ${index + 1}`));
      },
    ),
    listForGroup: jest.fn(async () => []),
    updateInGroup: jest.fn(async () => profile()),
    replaceCodeHash: jest.fn(async () => {
      const failure = failures.shift();
      if (failure) throw failure;
      return profile();
    }),
  };
  return { repository, records };
}

function collision() {
  return Object.assign(new Error('duplicate hash'), {
    code: '23505',
    constraint: CHILD_CODE_HASH_UNIQUE_CONSTRAINT,
  });
}

describe('ChildrenService', () => {
  it.each([
    {},
    { names: [] },
    { names: [''] },
    { names: ['   '] },
    { names: ['A'.repeat(81)] },
    { names: ['Ana'], loginCodeHash: 'client' },
    { names: Array.from({ length: 51 }, () => 'Ana') },
  ])('rejects invalid creation input: %p', async (body) => {
    const { repository } = repositoryDouble();
    const service = new ChildrenService(
      repository as never,
      () => 'CODE-0000-0000',
    );
    // FR-C01, FR-C02, BR-05: only a bounded names array is client-controlled.
    await expect(
      service.create(body, 'group-1', 'user-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.createBatch).not.toHaveBeenCalled();
  });

  it('creates a trimmed batch and returns plaintext only in creation output', async () => {
    const { repository, records } = repositoryDouble();
    let index = 0;
    const service = new ChildrenService(repository as never, () =>
      `0000-0000-000${++index}`.padStart(14, '0'),
    );
    const result = await service.create(
      { names: [' Ana ', 'Luis'] },
      'group-1',
      'user-1',
    );

    // FR-C02, D-10: repository receives hashes while response gets one-time codes.
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      name: 'Child 1',
      code: expect.any(String),
    });
    expect(result[0]).not.toHaveProperty('loginCodeHash');
    expect(result[0]).not.toHaveProperty('groupId');
    expect(records).toEqual([
      expect.objectContaining({
        name: 'Ana',
        loginCodeHash: expect.any(String),
      }),
      expect.objectContaining({
        name: 'Luis',
        loginCodeHash: expect.any(String),
      }),
    ]);
    expect(JSON.stringify(records)).not.toContain(result[0].code);
  });

  it('retries only the named hash collision and uses a fresh transaction input', async () => {
    const { repository } = repositoryDouble({ failures: [collision()] });
    const generator = jest
      .fn<() => string>()
      .mockReturnValueOnce('0000-0000-0000')
      .mockReturnValueOnce('1111-1111-1111');
    const service = new ChildrenService(repository as never, generator);

    await expect(
      service.create({ names: ['Ana'] }, 'group-1', 'user-1'),
    ).resolves.toHaveLength(1);
    expect(repository.createBatch).toHaveBeenCalledTimes(2);
    expect(generator).toHaveBeenCalledTimes(2);
  });

  it('does not retry unrelated uniqueness failures or repeated hash collisions', async () => {
    const unrelated = Object.assign(new Error('other unique'), {
      code: '23505',
      constraint: 'other_constraint',
    });
    const first = repositoryDouble({ failures: [unrelated] });
    await expect(
      new ChildrenService(
        first.repository as never,
        () => '0000-0000-0000',
      ).create({ names: ['Ana'] }, 'group-1', 'user-1'),
    ).rejects.toBe(unrelated);
    expect(first.repository.createBatch).toHaveBeenCalledTimes(1);

    const bounded = repositoryDouble({
      failures: Array.from({ length: 5 }, collision),
    });
    // FR-C02, D-10: exhausted collisions become a clean secret-free server error.
    await expect(
      new ChildrenService(
        bounded.repository as never,
        () => '0000-0000-0000',
      ).create({ names: ['Ana'] }, 'group-1', 'user-1'),
    ).rejects.toMatchObject<Partial<InternalServerErrorException>>({
      message: 'Unable to generate unique codes',
    });
    expect(bounded.repository.createBatch).toHaveBeenCalledTimes(5);
  });

  it('hides inaccessible groups during create and list', async () => {
    const { repository } = repositoryDouble({ member: false });
    const service = new ChildrenService(
      repository as never,
      () => '0000-0000-0000',
    );
    await expect(
      service.create({ names: ['Ana'] }, 'secret-group', 'user-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.listFor('secret-group', 'user-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it.each([
    {},
    { name: 'Ana' },
    { name: 'Ana', age: -1, periodAmount: null, currency: null },
    { name: 'Ana', age: 151, periodAmount: null, currency: null },
    { name: 'Ana', age: 2147483648, periodAmount: null, currency: null },
    { name: 'Ana', age: 1.5, periodAmount: null, currency: null },
    { name: 'Ana', age: '9', periodAmount: null, currency: null },
    { name: 'Ana', age: null, periodAmount: -1, currency: 'coins' },
    { name: 'Ana', age: null, periodAmount: 1, currency: 'coins' },
    { name: 'Ana', age: null, periodAmount: 1.25, currency: 'coins' },
    { name: 'Ana', age: null, periodAmount: '', currency: 'coins' },
    { name: 'Ana', age: null, periodAmount: '-1', currency: 'coins' },
    { name: 'Ana', age: null, periodAmount: '1.234', currency: 'coins' },
    { name: 'Ana', age: null, periodAmount: '1.', currency: 'coins' },
    { name: 'Ana', age: null, periodAmount: '.5', currency: 'coins' },
    { name: 'Ana', age: null, periodAmount: '1e2', currency: 'coins' },
    { name: 'Ana', age: null, periodAmount: '1', currency: null },
    { name: 'Ana', age: null, periodAmount: null, currency: 'coins' },
    {
      name: 'Ana',
      age: null,
      periodAmount: null,
      currency: null,
      loginCodeHash: 'client',
    },
  ])('rejects invalid profile edits: %p', async (body) => {
    const { repository } = repositoryDouble();
    const service = new ChildrenService(
      repository as never,
      () => '0000-0000-0000',
    );
    // FR-C03: complete, typed profile values are required together.
    await expect(
      service.update(body, 'group-1', 'child-1', 'user-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.updateInGroup).not.toHaveBeenCalled();
  });

  it.each([0, 150])(
    'updates profiles with valid boundary age %i',
    async (age) => {
      const { repository } = repositoryDouble();
      const service = new ChildrenService(
        repository as never,
        () => '0000-0000-0000',
      );
      await expect(
        service.update(
          { name: ' Ana ', age, periodAmount: '12.50', currency: 'money' },
          'group-1',
          'child-1',
          'user-1',
        ),
      ).resolves.toMatchObject({ id: 'child-1' });
      expect(repository.updateInGroup).toHaveBeenCalledWith(
        'group-1',
        'child-1',
        'user-1',
        { name: 'Ana', age, periodAmount: '12.50', currency: 'money' },
      );
    },
  );

  describe('regenerateCode', () => {
    it('stores only the new hash and returns the plaintext once', async () => {
      const { repository } = repositoryDouble();
      const service = new ChildrenService(
        repository as never,
        () => 'ABCD-EFGH-JKMN',
      );
      const result = await service.regenerateCode(
        'group-1',
        'child-1',
        'user-1',
      );
      // FR-C04, BR-06, D-10
      expect(result.code).toBe('ABCD-EFGH-JKMN');
      expect(result).not.toHaveProperty('groupId');
      expect(result).not.toHaveProperty('loginCodeHash');
      const [, , , storedHash] = repository.replaceCodeHash.mock
        .calls[0] as unknown as string[];
      expect(storedHash).toMatch(/^[0-9a-f]{64}$/);
      expect(storedHash).not.toContain('ABCD');
    });

    it('returns not found when the child is not reachable', async () => {
      const { repository } = repositoryDouble();
      repository.replaceCodeHash.mockResolvedValueOnce(undefined as never);
      const service = new ChildrenService(repository as never, () => 'A');
      await expect(
        service.regenerateCode('group-1', 'child-x', 'user-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('retries a named hash collision with a fresh code, bounded', async () => {
      const { repository } = repositoryDouble({ failures: [collision()] });
      const generator = jest
        .fn<() => string>()
        .mockReturnValueOnce('0000-0000-0001')
        .mockReturnValueOnce('0000-0000-0002');
      const service = new ChildrenService(repository as never, generator);
      const result = await service.regenerateCode(
        'group-1',
        'child-1',
        'user-1',
      );
      expect(result.code).toBe('0000-0000-0002');

      const { repository: failing } = repositoryDouble({
        failures: Array.from({ length: 5 }, collision),
      });
      const bounded = new ChildrenService(failing as never, () => '0000');
      await expect(
        bounded.regenerateCode('group-1', 'child-1', 'user-1'),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
      expect(failing.replaceCodeHash).toHaveBeenCalledTimes(5);
    });

    it('does not retry or leak other errors', async () => {
      const { repository } = repositoryDouble({
        failures: [new Error('boom')],
      });
      const service = new ChildrenService(repository as never, () => '0000');
      await expect(
        service.regenerateCode('group-1', 'child-1', 'user-1'),
      ).rejects.toThrow('boom');
      expect(repository.replaceCodeHash).toHaveBeenCalledTimes(1);
    });
  });
});
