import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest, SessionAuth } from '../auth/auth.guard';
import { AuthGuard } from '../auth/auth.guard';
import { TasksService } from './tasks.service';

type TasksRequest = AuthenticatedRequest & { auth: SessionAuth };

@Controller('groups/:groupId')
@UseGuards(AuthGuard)
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get('tasks')
  listTasks(@Req() request: TasksRequest, @Param('groupId') groupId: string) {
    // FR-T01, FR-T02: catalogue access is scoped to the session member's group.
    return this.tasks.listFor(groupId, request.auth.user.id);
  }

  @Post('tasks')
  createTask(
    @Req() request: TasksRequest,
    @Param('groupId') groupId: string,
    @Body() body: unknown,
  ) {
    // FR-T01, FR-T02, D-55
    return this.tasks.create(body, groupId, request.auth.user.id);
  }

  @Patch('tasks/:taskId')
  updateTask(
    @Req() request: TasksRequest,
    @Param('groupId') groupId: string,
    @Param('taskId') taskId: string,
    @Body() body: unknown,
  ) {
    // FR-T01, FR-T02, D-55: changing a kind with assignments is a 409 conflict.
    return this.tasks.update(body, groupId, taskId, request.auth.user.id);
  }

  @Delete('tasks/:taskId')
  @HttpCode(204)
  async deleteTask(
    @Req() request: TasksRequest,
    @Param('groupId') groupId: string,
    @Param('taskId') taskId: string,
  ) {
    await this.tasks.delete(groupId, taskId, request.auth.user.id);
  }

  @Put('children/:childId/tasks/:taskId')
  assignTask(
    @Req() request: TasksRequest,
    @Param('groupId') groupId: string,
    @Param('childId') childId: string,
    @Param('taskId') taskId: string,
    @Body() body: unknown,
  ) {
    // FR-T02, FR-T03, BR-02
    return this.tasks.assign(
      body,
      groupId,
      childId,
      taskId,
      request.auth.user.id,
    );
  }

  @Delete('children/:childId/tasks/:taskId')
  @HttpCode(204)
  async unassignTask(
    @Req() request: TasksRequest,
    @Param('groupId') groupId: string,
    @Param('childId') childId: string,
    @Param('taskId') taskId: string,
  ) {
    await this.tasks.unassign(groupId, childId, taskId, request.auth.user.id);
  }

  @Get('children/:childId/tasks')
  listChildTasks(
    @Req() request: TasksRequest,
    @Param('groupId') groupId: string,
    @Param('childId') childId: string,
  ) {
    // FR-T03, FR-T04, D-55
    return this.tasks.listChildTasks(groupId, childId, request.auth.user.id);
  }
}
