import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type AssignmentRecord,
  type ChildTaskRecord,
  type TaskKind,
  type TaskRecord,
  SimpleTaskCountError,
  TaskKindConflictError,
  TaskResourceNotFoundError,
  TasksRepository,
} from './tasks.repository';

const TITLE_MAX_LENGTH = 120;
const POSTGRES_INTEGER_MAX = 2_147_483_647;

type TaskInput = { title: string; kind: TaskKind };

@Injectable()
export class TasksService {
  constructor(private readonly tasks: TasksRepository) {}

  async create(input: unknown, groupId: string, userId: string) {
    const parsed = this.parseTask(input);
    const task = await this.tasks.create(
      groupId,
      userId,
      parsed.title,
      parsed.kind,
    );
    if (!task) throw new NotFoundException();
    return task;
  }

  async listFor(groupId: string, userId: string): Promise<TaskRecord[]> {
    const records = await this.tasks.listForGroup(groupId, userId);
    if (
      records.length === 0 &&
      !(await this.tasks.isGroupMember(groupId, userId))
    ) {
      throw new NotFoundException();
    }
    return records;
  }

  async update(
    input: unknown,
    groupId: string,
    taskId: string,
    userId: string,
  ): Promise<TaskRecord> {
    const parsed = this.parseTask(input);
    try {
      return await this.tasks.update(
        groupId,
        taskId,
        userId,
        parsed.title,
        parsed.kind,
      );
    } catch (error) {
      this.rethrowRepositoryError(error);
    }
  }

  async delete(groupId: string, taskId: string, userId: string): Promise<void> {
    if (!(await this.tasks.delete(groupId, taskId, userId))) {
      throw new NotFoundException();
    }
  }

  async assign(
    input: unknown,
    groupId: string,
    childId: string,
    taskId: string,
    userId: string,
  ): Promise<AssignmentRecord> {
    // Validate the request before membership/resource lookup so all malformed input is 400.
    const body = this.objectBody(input, 'A task assignment body is required');
    if (
      Object.keys(body).length !== 1 ||
      !Object.hasOwn(body, 'requiredCount')
    ) {
      throw new BadRequestException('Invalid assignment fields');
    }
    const requiredCount = body.requiredCount;
    if (
      !Number.isInteger(requiredCount) ||
      (requiredCount as number) <= 0 ||
      (requiredCount as number) > POSTGRES_INTEGER_MAX
    ) {
      throw new BadRequestException(
        'Required count must be a positive PostgreSQL integer',
      );
    }
    try {
      // FR-T02, FR-T03, BR-02: the repository enforces simple count 1 while locked.
      return await this.tasks.upsertAssignment(
        groupId,
        childId,
        taskId,
        userId,
        requiredCount as number,
      );
    } catch (error) {
      this.rethrowRepositoryError(error);
    }
  }

  async unassign(
    groupId: string,
    childId: string,
    taskId: string,
    userId: string,
  ): Promise<void> {
    if (
      !(await this.tasks.deleteAssignment(groupId, childId, taskId, userId))
    ) {
      throw new NotFoundException();
    }
  }

  async listChildTasks(
    groupId: string,
    childId: string,
    userId: string,
  ): Promise<ChildTaskRecord[]> {
    // FR-T04, D-53: pending is derived and is never persisted as completion state.
    const records = await this.tasks.listChildTasks(groupId, childId, userId);
    if (
      !records.length &&
      !(await this.tasks.childExists(groupId, childId, userId))
    ) {
      throw new NotFoundException();
    }
    return records;
  }

  private parseTask(input: unknown): TaskInput {
    const body = this.objectBody(input, 'A task body is required');
    if (
      Object.keys(body).length !== 2 ||
      !Object.hasOwn(body, 'title') ||
      !Object.hasOwn(body, 'kind')
    ) {
      throw new BadRequestException('Invalid task fields');
    }
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) throw new BadRequestException('Task title is required');
    if (title.length > TITLE_MAX_LENGTH) {
      throw new BadRequestException(
        'Task title must be 120 characters or fewer',
      );
    }
    if (body.kind !== 'simple' && body.kind !== 'multi') {
      throw new BadRequestException('Task kind must be simple or multi');
    }
    return { title, kind: body.kind };
  }

  private objectBody(input: unknown, message: string): Record<string, unknown> {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException(message);
    }
    return input as Record<string, unknown>;
  }

  private rethrowRepositoryError(error: unknown): never {
    if (error instanceof TaskResourceNotFoundError)
      throw new NotFoundException();
    if (error instanceof SimpleTaskCountError) {
      throw new BadRequestException('Simple tasks require a count of 1');
    }
    if (error instanceof TaskKindConflictError) {
      throw new ConflictException(
        'Task kind cannot change while it has assignments',
      );
    }
    throw error;
  }
}
