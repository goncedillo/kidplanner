import { Inject, Injectable } from '@nestjs/common';
import { Kysely } from 'kysely';
import { betterAuth } from 'better-auth';
import type { Session, User } from 'better-auth';
import { bearer } from 'better-auth/plugins/bearer';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { oneTap } from 'better-auth/plugins/one-tap';
import { DATABASE } from '../../database/database.module';
import type { AppDatabase, AuthDatabase } from '../../database/database.types';
import type { AuthConfig } from './auth.config';
import { EMAIL_TRANSPORT, type EmailTransport } from './email-transport';

export const AUTH_CONFIG = Symbol('AUTH_CONFIG');
export const BETTER_AUTH = Symbol('BETTER_AUTH');

export interface BetterAuthInstance {
  handler(request: Request): Promise<Response>;
  api: {
    getSession(options: {
      headers: Headers;
    }): Promise<{ session: Session; user: User } | null>;
  };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(BETTER_AUTH)
    private readonly auth: BetterAuthInstance,
  ) {}

  get handler() {
    return this.auth.handler;
  }

  async handle(request: Request) {
    const response = await this.auth.handler(request);
    // FR-G01: invalid Google tokens and OTPs are authentication failures.
    const pathname = new URL(request.url).pathname;
    const authenticationPath =
      pathname.endsWith('/one-tap/callback') ||
      pathname.endsWith('/sign-in/email-otp');
    if (authenticationPath && response.status === 400) {
      return new Response(response.body, {
        status: 401,
        headers: response.headers,
      });
    }
    return response;
  }

  getSession(headers: Headers) {
    return this.auth.api.getSession({ headers });
  }
}

export function createBetterAuth(
  database: Kysely<AuthDatabase | AppDatabase> | undefined,
  config: AuthConfig,
  email: EmailTransport,
): BetterAuthInstance {
  return betterAuth({
    ...(database ? { database: { db: database, type: 'postgres' } } : {}),
    appName: 'KidPlanner',
    secret: config.secret,
    baseURL: config.baseURL,
    basePath: '/api/auth',
    trustedOrigins: [config.frontendOrigin],
    socialProviders: {
      google: {
        clientId: config.googleClientId,
        clientSecret: config.googleClientSecret,
      },
    },
    emailAndPassword: { enabled: false },
    plugins: [
      // D-23: the session is returned to and restored by the SPA as a bearer token.
      bearer(),
      // FR-G01: Google Identity Services posts an ID Token without a redirect.
      oneTap({ clientId: config.googleClientId }),
      // FR-G01, Q-10: six-digit single-use code, valid for five minutes.
      emailOTP({
        otpLength: 6,
        expiresIn: 5 * 60,
        allowedAttempts: 3,
        storeOTP: 'hashed',
        resendStrategy: 'rotate',
        disableSignUp: false,
        async sendVerificationOTP({ email: recipient, otp, type }) {
          if (type === 'sign-in') {
            await email.sendOtp({ to: recipient, code: otp });
          }
        },
      }),
    ],
  });
}

export const authProviders = [
  {
    provide: BETTER_AUTH,
    inject: [DATABASE, AUTH_CONFIG, EMAIL_TRANSPORT],
    useFactory: createBetterAuth,
  },
  AuthService,
];
