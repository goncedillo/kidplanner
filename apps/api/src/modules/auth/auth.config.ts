export interface AuthConfig {
  secret: string;
  baseURL: string;
  frontendOrigin: string;
  googleClientId: string;
  googleClientSecret: string;
  temEndpoint: string;
  temToken: string;
  temSender: string;
}

function required(name: keyof NodeJS.ProcessEnv): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

export function loadAuthConfig(): AuthConfig {
  // D-20: all runtime configuration is environment driven.
  const testMode =
    process.env.AUTH_TEST_MODE === 'true' && process.env.NODE_ENV === 'test';
  const fallback = (name: string) =>
    process.env[name]?.trim() || (testMode ? `test-${name}` : required(name));

  return {
    secret: fallback('BETTER_AUTH_SECRET'),
    baseURL: fallback('BETTER_AUTH_URL').replace(/\/$/, ''),
    frontendOrigin: fallback('FRONTEND_ORIGIN').replace(/\/$/, ''),
    googleClientId: fallback('GOOGLE_CLIENT_ID'),
    googleClientSecret: fallback('GOOGLE_CLIENT_SECRET'),
    temEndpoint:
      process.env.TEM_ENDPOINT ??
      'https://api.scaleway.com/transactional-email/v1alpha1/regions/fr-par/emails',
    temToken: fallback('TEM_SECRET_KEY'),
    temSender: fallback('TEM_SENDER_EMAIL'),
  };
}
