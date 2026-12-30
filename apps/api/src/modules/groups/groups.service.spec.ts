import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import type { CreateGroupRecord } from './groups.repository';
import { GroupsService } from './groups.service';

function response(code = 'A1B2C3D4', name = 'Casa') {
  return { id: 'group-1', name, code, periodType: 'weekly' as const };
}

function repositoryDouble(
  options: {
    failures?: Array<unknown | undefined>;
    membershipFailure?: unknown;
  } = {},
) {
  const failures = [...(options.failures ?? [])];
  const groups: CreateGroupRecord[] = [];
  const createWithOwner = jest.fn(async (input: CreateGroupRecord) => {
    const failure = failures.shift();
    if (failure) throw failure;
    if (options.membershipFailure) throw options.membershipFailure;
    groups.push(input);
    return response(input.code, input.name);
  });
  const listForUser = jest.fn(async () => []);
  return { repository: { createWithOwner, listForUser }, groups };
}

describe('GroupsService.create', () => {
  it('rejects empty and whitespace-only names', async () => {
    // FR-G02: the name is the only accepted client-controlled field.
    const { repository } = repositoryDouble();
    const service = new GroupsService(repository as never, () => 'CODE');
    await expect(service.create({ name: '' }, 'user-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.create({ name: '   ' }, 'user-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a trimmed group name longer than 80 characters', async () => {
    // FR-G02: group names are capped after trimming client whitespace.
    const { repository } = repositoryDouble();
    const service = new GroupsService(repository as never, () => 'CODE');

    await expect(
      service.create({ name: `  ${'a'.repeat(81)}  ` }, 'user-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create({ name: `  ${'a'.repeat(80)}  ` }, 'user-1'),
    ).resolves.toMatchObject({ name: 'a'.repeat(80) });
  });

  it('rejects client-controlled code, owner and period fields', async () => {
    // FR-G03, BR-04: code and weekly period are controlled by the server.
    const { repository } = repositoryDouble();
    const service = new GroupsService(repository as never, () => 'CODE');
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

  it('creates a trimmed group and owner membership with a weekly period', async () => {
    // FR-G02, FR-G03, BR-04: service sends one atomic repository operation.
    const { repository, groups } = repositoryDouble();
    const generator = jest.fn(() => 'PERSISTENT1');
    const service = new GroupsService(repository as never, generator);

    await expect(
      service.create({ name: '  Casa  ' }, 'user-1'),
    ).resolves.toEqual(response('PERSISTENT1'));
    expect(groups).toEqual([
      expect.objectContaining({
        name: 'Casa',
        code: 'PERSISTENT1',
        creatorId: 'user-1',
        periodType: 'weekly',
        membershipId: expect.any(String),
      }),
    ]);
  });

  it('retries a bounded number of code collisions', async () => {
    // FR-G03: database uniqueness wins and collisions use a fresh generated code.
    const collision = Object.assign(new Error('duplicate'), { code: '23505' });
    const { repository } = repositoryDouble({ failures: [collision] });
    const generator = jest
      .fn<() => string>()
      .mockReturnValueOnce('COLLISION')
      .mockReturnValueOnce('NEWCODE');
    const service = new GroupsService(repository as never, generator);

    await expect(service.create({ name: 'Casa' }, 'user-1')).resolves.toEqual(
      response('NEWCODE'),
    );
    expect(generator).toHaveBeenCalledTimes(2);
  });

  it('propagates owner membership creation failures', async () => {
    const failure = new Error('membership failed');
    const { repository, groups } = repositoryDouble({
      membershipFailure: failure,
    });
    const service = new GroupsService(repository as never, () => 'CODE');

    await expect(service.create({ name: 'Casa' }, 'user-1')).rejects.toBe(
      failure,
    );
    expect(groups).toHaveLength(0);
  });
});
