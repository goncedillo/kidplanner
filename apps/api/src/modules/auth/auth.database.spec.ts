import { jest } from '@jest/globals';
import { Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';

const betterAuth = jest.fn(() => ({ handler: jest.fn(), api: {} }));
await jest.unstable_mockModule('better-auth', () => ({ betterAuth }));

const { createBetterAuth } = await import('./auth.service');

describe('createBetterAuth database configuration', () => {
  afterEach(() => {
    betterAuth.mockClear();
  });

  it('passes a Kysely database with its explicit PostgreSQL type', async () => {
    // D-18: Better Auth receives the shared Kysely instance through its typed database form.
    const pool = new Pool({
      connectionString: 'postgres://unused:unused@localhost/unused',
    });
    const database = new Kysely({
      dialect: new PostgresDialect({ pool }),
    });

    try {
      createBetterAuth(
        database,
        {
          secret: 'test-secret-that-is-long-enough-1234567890',
          baseURL: 'http://localhost:3000',
          frontendOrigin: 'http://localhost:4300',
          googleClientId: 'google-client',
          googleClientSecret: 'google-secret',
          temEndpoint: 'https://tem.example.test/emails',
          temToken: 'tem-token',
          temSender: 'auth@example.test',
        },
        {
          sendOtp: jest.fn(async () => undefined),
        },
      );

      expect(betterAuth).toHaveBeenCalledWith(
        expect.objectContaining({
          database: { db: database, type: 'postgres' },
        }),
      );
    } finally {
      await database.destroy();
    }
  });
});
