import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AuthConfig } from './auth.config';
import type { EmailTransport } from './email-transport';

const load = new Function('specifier', 'return import(specifier)') as (
  specifier: string,
) => Promise<Record<string, unknown>>;
const verifyGoogleIdToken = jest.fn<
  (options: { token: string; audience: string }) => Promise<{
    sub: string;
    email: string;
    email_verified: string;
    name: string;
    picture: string;
  } | null>
>();
const googleModule = await load('@better-auth/core/social-providers');
jest.unstable_mockModule('@better-auth/core/social-providers', () => ({
  ...googleModule,
  verifyGoogleIdToken,
}));

const config: AuthConfig = {
  secret: 'integration-test-secret-that-is-long-enough-1234567890',
  baseURL: 'http://localhost:3000',
  frontendOrigin: 'http://localhost:4300',
  googleClientId: 'google-client',
  googleClientSecret: 'google-secret',
  temEndpoint: 'https://tem.example.test/emails',
  temToken: 'tem-token',
  temSender: 'auth@example.test',
};

type BetterAuth = ReturnType<
  (typeof import('./auth.service'))['createBetterAuth']
>;
type Service = InstanceType<(typeof import('./auth.service'))['AuthService']>;

function post(path: string, body: unknown, authorization?: string) {
  return new Request(`${config.baseURL}/api/auth${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: config.frontendOrigin,
      ...(authorization ? { Authorization: `Bearer ${authorization}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

describe('admin auth integration', () => {
  let auth: BetterAuth;
  let service: Service;
  let app: INestApplication;
  let apiURL: string;
  let createBetterAuth: (typeof import('./auth.service'))['createBetterAuth'];
  let AuthService: (typeof import('./auth.service'))['AuthService'];
  let AuthGuard: (typeof import('./auth.guard'))['AuthGuard'];
  let SessionController: (typeof import('./session.controller'))['SessionController'];
  const messages: Array<{ to: string; code: string }> = [];
  const email: EmailTransport = {
    sendOtp: jest.fn(async (message: { to: string; code: string }) => {
      messages.push(message);
    }),
  };

  beforeAll(async () => {
    ({ createBetterAuth, AuthService } = (await load(
      './auth.service',
    )) as typeof import('./auth.service'));
    ({ AuthGuard } = (await load(
      './auth.guard',
    )) as typeof import('./auth.guard'));
    ({ SessionController } = (await load(
      './session.controller',
    )) as typeof import('./session.controller'));
  });

  beforeEach(async () => {
    jest.useFakeTimers({ now: new Date('2026-12-08T12:00:00.000Z') });
    messages.length = 0;
    verifyGoogleIdToken.mockReset();
    // Better Auth falls back to its in-memory adapter when no Kysely instance is passed.
    auth = createBetterAuth(undefined, config, email);
    service = new AuthService(auth);

    const module = await Test.createTestingModule({
      controllers: [
        SessionController as (typeof import('./session.controller'))['SessionController'],
      ],
      providers: [
        { provide: AuthService, useValue: service },
        AuthGuard as (typeof import('./auth.guard'))['AuthGuard'],
      ],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableCors({
      origin: (
        origin: string | undefined,
        callback: (error: Error | null, allow?: boolean) => void,
      ) => {
        callback(null, !origin || origin === config.frontendOrigin);
      },
      allowedHeaders: ['Authorization', 'Content-Type'],
      credentials: false,
    });
    await app.listen(0);
    apiURL = await app.getUrl();
  });

  afterEach(async () => {
    await app?.close();
    jest.useRealTimers();
  });

  async function signInWithOtp(emailAddress = 'admin@example.test') {
    const sent = await service.handle(
      post('/email-otp/send-verification-otp', {
        email: emailAddress,
        type: 'sign-in',
      }),
    );
    expect(sent.status).toBe(200);
    const code = messages.at(-1)?.code;
    expect(code).toMatch(/^\d{6}$/);
    return service.handle(
      post('/sign-in/email-otp', { email: emailAddress, otp: code }),
    );
  }

  it('signs in with Google, creates the user, issues a token and authorizes /api/me', async () => {
    // FR-G01 scenario 1: the provider verifier is mocked; Better Auth owns persistence and session creation.
    verifyGoogleIdToken.mockResolvedValue({
      sub: 'google-user-1',
      email: 'google-admin@example.test',
      email_verified: 'true',
      name: 'Google Admin',
      picture: 'https://example.test/avatar.png',
    });

    const idToken = [
      Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString(
        'base64url',
      ),
      Buffer.from(
        JSON.stringify({
          sub: 'google-user-1',
          email: 'google-admin@example.test',
          email_verified: true,
          name: 'Google Admin',
          picture: 'https://example.test/avatar.png',
        }),
      ).toString('base64url'),
      '',
    ].join('.');
    const signIn = await service.handle(post('/one-tap/callback', { idToken }));

    expect(signIn.status).toBe(200);
    const token = signIn.headers.get('set-auth-token');
    expect(token).toBeTruthy();
    const user = (await signIn.json()) as { user: { email: string } };
    expect(user.user.email).toBe('google-admin@example.test');
    const me = await fetch(`${apiURL}/api/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(me.status).toBe(200);
    await expect(me.json()).resolves.toMatchObject({
      email: 'google-admin@example.test',
    });
  });

  it('signs in with a single-use email OTP and revokes the session on sign-out', async () => {
    // FR-G01, Q-10, D-09, D-23: mocked mail + real Better Auth routes and store.
    const signIn = await signInWithOtp();
    expect(signIn.status).toBe(200);
    const token = signIn.headers.get('set-auth-token');
    expect(token).toBeTruthy();
    expect(
      await auth.api.getSession({
        headers: new Headers({ authorization: `Bearer ${token}` }),
      }),
    ).toBeTruthy();

    const code = messages.at(-1)?.code;
    const reused = await service.handle(
      post('/sign-in/email-otp', { email: 'admin@example.test', otp: code }),
    );
    expect(reused.status).toBe(401);

    expect(
      (await service.handle(post('/sign-out', {}, token ?? undefined))).status,
    ).toBe(200);
    expect(
      await auth.api.getSession({
        headers: new Headers({ authorization: `Bearer ${token}` }),
      }),
    ).toBeNull();
  });

  it('rejects an expired OTP with 401', async () => {
    // FR-G01 scenario 5, Q-10: email OTP lifetime is exactly five minutes.
    const sent = await service.handle(
      post('/email-otp/send-verification-otp', {
        email: 'expired@example.test',
        type: 'sign-in',
      }),
    );
    expect(sent.status).toBe(200);
    const code = messages.at(-1)?.code;

    jest.advanceTimersByTime(5 * 60 * 1000 + 1);
    const response = await service.handle(
      post('/sign-in/email-otp', { email: 'expired@example.test', otp: code }),
    );

    expect(response.status).toBe(401);
  });

  it('rejects /api/me with missing, expired and revoked tokens over HTTP', async () => {
    // FR-G01 scenario 8, Q-10: the real guard must turn absent or invalid sessions into 401.
    const missing = await fetch(`${apiURL}/api/me`);
    expect(missing.status).toBe(401);

    const signIn = await signInWithOtp('expired-session@example.test');
    expect(signIn.status).toBe(200);
    const expiredToken = signIn.headers.get('set-auth-token');
    expect(expiredToken).toBeTruthy();
    jest.advanceTimersByTime(8 * 24 * 60 * 60 * 1000);
    const expired = await fetch(`${apiURL}/api/me`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    expect(expired.status).toBe(401);

    jest.setSystemTime(new Date('2026-12-08T12:00:00.000Z'));
    const revokedSignIn = await signInWithOtp('revoked@example.test');
    expect(revokedSignIn.status).toBe(200);
    const revokedToken = revokedSignIn.headers.get('set-auth-token');
    expect(revokedToken).toBeTruthy();
    await service.handle(post('/sign-out', {}, revokedToken ?? undefined));
    const revoked = await fetch(`${apiURL}/api/me`, {
      headers: { Authorization: `Bearer ${revokedToken}` },
    });
    expect(revoked.status).toBe(401);
  });

  it('rejects a wrong OTP with 401', async () => {
    const wrongOtp = await service.handle(
      post('/sign-in/email-otp', {
        email: 'admin@example.test',
        otp: '000000',
      }),
    );
    expect(wrongOtp.status).toBe(401);
  });

  it('rejects an invalid Google token with 401 through the verifier seam', async () => {
    // FR-G01: Google verification is mocked and never contacts the provider.
    verifyGoogleIdToken.mockResolvedValue(null);
    const response = await service.handle(
      post('/one-tap/callback', { idToken: 'invalid-google-token' }),
    );

    expect(response.status).toBe(401);
    expect(verifyGoogleIdToken).toHaveBeenCalledWith({
      token: 'invalid-google-token',
      audience: config.googleClientId,
    });
  });

  it('rejects CORS requests from a non-frontend origin', async () => {
    // D-23: bearer API access is restricted to the configured frontend origin.
    const response = await fetch(`${apiURL}/api/me`, {
      headers: { Origin: 'https://untrusted.example.test' },
    });

    expect(response.headers.get('access-control-allow-origin')).toBeNull();
    expect(response.status).toBe(401);
  });
});
