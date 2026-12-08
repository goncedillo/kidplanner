import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from './auth.guard';
import { AuthGuard } from './auth.guard';

@Controller('me')
@UseGuards(AuthGuard)
export class SessionController {
  @Get()
  current(@Req() request: AuthenticatedRequest) {
    return request.auth?.user;
  }
}
