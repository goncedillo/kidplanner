import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';

export interface SessionAuth {
  session: unknown;
  user: { id: string };
}

export interface AuthenticatedRequest extends Request {
  auth?: SessionAuth;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // FR-G01: all protected admin requests require a valid revocable session.
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const session = await this.auth.getSession(
      new Headers(request.headers as Record<string, string>),
    );
    if (!session) {
      throw new UnauthorizedException();
    }
    request.auth = session;
    return true;
  }
}
