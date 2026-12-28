import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/auth.guard';
import { AuthGuard } from '../auth/auth.guard';
import { GroupsService } from './groups.service';

type GroupRequest = AuthenticatedRequest & {
  auth: { session: unknown; user: { id: string } };
};

@Controller('groups')
@UseGuards(AuthGuard)
export class GroupsController {
  constructor(private readonly groups: GroupsService) {}

  @Post()
  create(@Req() request: GroupRequest, @Body() body: unknown) {
    // FR-G02, FR-G03, BR-04: authenticated creation controls all server fields.
    return this.groups.create(body, request.auth.user.id);
  }

  @Get()
  list(@Req() request: GroupRequest) {
    // FR-G02: list only groups visible through this session user's memberships.
    return this.groups.listFor(request.auth.user.id);
  }
}
