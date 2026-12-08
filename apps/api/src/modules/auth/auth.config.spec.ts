import { loadAuthConfig } from './auth.config';

const ENV_KEYS = [
  'BETTER_AUTH_SECRET',
  'BETTER_AUTH_URL',
  'FRONTEND_ORIGIN',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'TEM_SECRET_KEY',
  'TEM_SENDER_EMAIL',
] as const;

function clearConfig() {
  for (const key of ENV_KEYS) delete process.env[key];
  delete process.env.AUTH_TEST_MODE;
  delete process.env.NODE_ENV;
}

describe('loadAuthConfig', () => {
  beforeEach(clearConfig);
  afterAll(clearConfig);

  it('fails fast when required portable configuration is missing', () => {
    // D-20: runtime configuration comes from the environment.
    expect(() => loadAuthConfig()).toThrow('BETTER_AUTH_SECRET is required');
  });

  it('does not allow test fallbacks in production', () => {
    // D-20, NFR-07: production never boots with known test credentials.
    process.env.AUTH_TEST_MODE = 'true';
    process.env.NODE_ENV = 'production';

    expect(() => loadAuthConfig()).toThrow('BETTER_AUTH_SECRET is required');
  });

  it('normalizes configured origins in test mode', () => {
    process.env.AUTH_TEST_MODE = 'true';
    process.env.NODE_ENV = 'test';
    process.env.BETTER_AUTH_URL = 'https://api.example.test/';
    process.env.FRONTEND_ORIGIN = 'https://app.example.test/';

    const config = loadAuthConfig();

    expect(config.baseURL).toBe('https://api.example.test');
    expect(config.frontendOrigin).toBe('https://app.example.test');
  });
});
