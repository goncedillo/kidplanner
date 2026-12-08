import { jest } from '@jest/globals';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard, type AuthenticatedRequest } from './auth.guard';
import type { AuthService } from './auth.service';

function contextFor(request: Partial<AuthenticatedRequest>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as ExecutionContext;
}

describe('AuthGuard', () => {
  it('rejects a request without a valid session', async () => {
    // FR-G01: missing and expired bearer tokens return 401.
    const auth = {
      getSession: jest
        .fn<(headers: Headers) => Promise<unknown>>()
        .mockResolvedValue(null),
    } as unknown as AuthService;

    await expect(
      new AuthGuard(auth).canActivate(contextFor({ headers: {} })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('attaches the verified session to the request', async () => {
    // D-23: the guard reads the Authorization bearer header.
    const session = { session: { id: 'session-1' }, user: { id: 'user-1' } };
    const request: Partial<AuthenticatedRequest> = {
      headers: { authorization: 'Bearer opaque-token' },
    };
    const getSession = jest
      .fn<(headers: Headers) => Promise<unknown>>()
      .mockResolvedValue(session);
    const auth = { getSession } as unknown as AuthService;

    await expect(
      new AuthGuard(auth).canActivate(contextFor(request)),
    ).resolves.toBe(true);
    expect(request.auth).toEqual(session);
    expect(getSession.mock.calls[0][0].get('authorization')).toBe(
      'Bearer opaque-token',
    );
  });
});
