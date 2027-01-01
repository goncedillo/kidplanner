import { jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  type ChildTaskRecord,
  SimpleTaskCountError,
  TaskKindConflictError,
  TaskResourceNotFoundError,
} from './tasks.repository';
import { TasksService } from './tasks.service';

function task(kind: 'simple' | 'multi' = 'simple') {
  return {
    id: 'task-1',
    groupId: 'group-1',
    title: 'Tidy room',
    kind,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function repositoryDouble() {
  return {
    isGroupMember: jest.fn(async () => true),
    create: jest.fn(async () => task()),
    listForGroup: jest.fn(async () => []),
    update: jest.fn(async () => task()),
    delete: jest.fn(async () => true),
    upsertAssignment: jest.fn(async () => ({
      id: 'assignment-1',
      groupId: 'group-1',
      taskId: 'task-1',
      childId: 'child-1',
      requiredCount: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    })),
    deleteAssignment: jest.fn(async () => true),
    listChildTasks: jest.fn(async (): Promise<ChildTaskRecord[]> => []),
    childExists: jest.fn(async () => true),
  };
}

describe('TasksService', () => {
  it.each([
    {},
    { title: '' },
    { title: ' ', kind: 'simple' },
    { title: 'A'.repeat(121), kind: 'multi' },
    { title: 'Task', kind: 'other' },
    { title: 'Task', kind: 'simple', client: true },
  ])('rejects invalid task input: %p', async (body) => {
    const repository = repositoryDouble();
    const service = new TasksService(repository as never);
    // FR-T01, FR-T02: strict bodies reject unknown client fields.
    await expect(
      service.create(body, 'group-1', 'user-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('trims task titles and passes typed catalogue values', async () => {
    const repository = repositoryDouble();
    const service = new TasksService(repository as never);
    await service.create(
      { title: '  Tidy room  ', kind: 'simple' },
      'group-1',
      'user-1',
    );
    expect(repository.create).toHaveBeenCalledWith(
      'group-1',
      'user-1',
      'Tidy room',
      'simple',
    );
  });

  it('maps inaccessible and missing resources to the same 404', async () => {
    const repository = repositoryDouble();
    repository.isGroupMember.mockResolvedValue(false);
    repository.update.mockRejectedValue(new TaskResourceNotFoundError());
    const service = new TasksService(repository as never);
    await expect(service.listFor('secret', 'user-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.update(
        { title: 'Task', kind: 'simple' },
        'secret',
        'missing',
        'user-1',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it.each([0, -1, 1.5, 2_147_483_648, '2', null])(
    'rejects invalid required count %p',
    async (requiredCount) => {
      const repository = repositoryDouble();
      const service = new TasksService(repository as never);
      // FR-T03: each multi-task count must fit PostgreSQL integer storage.
      await expect(
        service.assign(
          { requiredCount },
          'group-1',
          'child-1',
          'task-1',
          'user-1',
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repository.upsertAssignment).not.toHaveBeenCalled();
    },
  );

  it.each([1, 2, 2_147_483_647])('accepts integer count %p', async (count) => {
    const repository = repositoryDouble();
    const service = new TasksService(repository as never);
    await service.assign(
      { requiredCount: count },
      'group-1',
      'child-1',
      'task-1',
      'user-1',
    );
    // FR-T03: repository decides whether a simple task is forced to one.
    expect(repository.upsertAssignment).toHaveBeenCalledWith(
      'group-1',
      'child-1',
      'task-1',
      'user-1',
      count,
    );
  });

  it('maps a simple task count other than one to 400', async () => {
    const repository = repositoryDouble();
    repository.upsertAssignment.mockRejectedValueOnce(
      new SimpleTaskCountError(),
    );
    const service = new TasksService(repository as never);
    await expect(
      service.assign(
        { requiredCount: 2 },
        'group-1',
        'child-1',
        'task-1',
        'user-1',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects unknown assignment fields', async () => {
    const repository = repositoryDouble();
    const service = new TasksService(repository as never);
    await expect(
      service.assign(
        { requiredCount: 2, status: 'done' },
        'group-1',
        'child-1',
        'task-1',
        'user-1',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('maps assignment and kind-change failures', async () => {
    const repository = repositoryDouble();
    const service = new TasksService(repository as never);
    repository.upsertAssignment.mockRejectedValueOnce(
      new TaskResourceNotFoundError(),
    );
    await expect(
      service.assign(
        { requiredCount: 2 },
        'group-1',
        'child-1',
        'task-1',
        'user-1',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    repository.update.mockRejectedValueOnce(new TaskKindConflictError());
    // FR-T02, BR-02, D-55: assignments make a kind mutation a conflict.
    await expect(
      service.update(
        { title: 'Task', kind: 'multi' },
        'group-1',
        'task-1',
        'user-1',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('returns pending child tasks without accepting completion state', async () => {
    const repository = repositoryDouble();
    repository.listChildTasks.mockResolvedValue([
      {
        id: 'task-1',
        title: 'Tidy room',
        kind: 'multi',
        requiredCount: 2,
        status: 'pending',
      },
    ]);
    const service = new TasksService(repository as never);
    // FR-T04, D-55: status is always derived pending in this slice.
    await expect(
      service.listChildTasks('group-1', 'child-1', 'user-1'),
    ).resolves.toEqual([
      expect.objectContaining({ requiredCount: 2, status: 'pending' }),
    ]);
  });
});
