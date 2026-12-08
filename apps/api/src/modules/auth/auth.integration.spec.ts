import { jest } from '@jest/globals';
import type { AuthConfig } from './auth.config';
import type { EmailTransport } from './email-transport';

const load = new Function('specifier', 'return import(specifier)') as (
  specifier: string,
) => Promise<Record<string, unknown>>;
const verifyGoogleIdToken = jest.fn();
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

type BetterAuth = ReturnType<(typeof import('./auth.service'))['createBetterAuth']>;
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
  let createBetterAuth: (typeof import('./auth.service'))['createBetterAuth'];
  let AuthService: (typeof import('./auth.service'))['AuthService'];
  const messages: Array<{ to: string; code: string }> = [];
  const email: EmailTransport = {
    sendOtp: jest.fn(async (message) => {
      messages.push(message);
    }),
  };

  beforeEach(async () => {
    jest.resetModules();
    messages.length = 0;
    verifyGoogleIdToken.mockReset();
    // Better Auth falls back to its in-memory adapter when no Kysely instance is passed.
    ({ createBetterAuth, AuthService } = await load('./auth.service'));
    auth = createBetterAuth(undefined, config, email);
    service = new AuthService(auth);
  });

  it('signs in with a single-use email OTP and revokes the session on sign-out', async () => {
    // FR-G01, Q-10, D-09, D-23: mocked mail + real Better Auth routes and store.
    expect(
      (await service.handle(post('/email-otp/send-verification-otp', {
        email: 'admin@example.test',
        type: 'sign-in',
      }))).status,
    ).toBe(200);
    const code = messages.at(-1)?.code;
    expect(code).toMatch(/^\d{6}$/);

    const signIn = await service.handle(
      post('/sign-in/email-otp', { email: 'admin@example.test', otp: code }),
    );
    expect(signIn.status).toBe(200);
    const token = signIn.headers.get('set-auth-token');
    expect(token).toBeTruthy();
    expect(
      await auth.api.getSession({
        headers: new Headers({ authorization: `Bearer ${token}` }),
      }),
    ).toBeTruthy();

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

  it('rejects a wrong OTP and missing session token', async () => {
    const wrongOtp = await service.handle(
      post('/sign-in/email-otp', {
        email: 'admin@example.test',
        otp: '000000',
      }),
    );
    expect(wrongOtp.status).toBe(401);
    expect(await auth.api.getSession({ headers: new Headers() })).toBeNull();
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
});
