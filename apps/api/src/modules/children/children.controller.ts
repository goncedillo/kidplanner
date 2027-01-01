import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest, SessionAuth } from '../auth/auth.guard';
import { AuthGuard } from '../auth/auth.guard';
import { ChildrenService } from './children.service';

type ChildrenRequest = AuthenticatedRequest & { auth: SessionAuth };

@Controller('groups/:groupId/children')
@UseGuards(AuthGuard)
export class ChildrenController {
  constructor(private readonly children: ChildrenService) {}

  @Post()
  @Header('Cache-Control', 'no-store')
  create(
    @Req() request: ChildrenRequest,
    @Param('groupId') groupId: string,
    @Body() body: unknown,
  ) {
    // FR-C01, FR-C02, BR-05: plaintext codes exist only in this no-store response.
    return this.children.create(body, groupId, request.auth.user.id);
  }

  @Get()
  list(@Req() request: ChildrenRequest, @Param('groupId') groupId: string) {
    // FR-C01, FR-C03: profiles never expose a login code or hash.
    return this.children.listFor(groupId, request.auth.user.id);
  }

  @Patch(':childId')
  update(
    @Req() request: ChildrenRequest,
    @Param('groupId') groupId: string,
    @Param('childId') childId: string,
    @Body() body: unknown,
  ) {
    // FR-C01, FR-C03, BR-05: updates are scoped to the session user's group.
    return this.children.update(body, groupId, childId, request.auth.user.id);
  }

  @Post(':childId/regenerate-code')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  regenerateCode(
    @Req() request: ChildrenRequest,
    @Param('groupId') groupId: string,
    @Param('childId') childId: string,
  ) {
    // FR-C04, BR-06: the new plaintext code exists only in this no-store response.
    return this.children.regenerateCode(groupId, childId, request.auth.user.id);
  }
}
