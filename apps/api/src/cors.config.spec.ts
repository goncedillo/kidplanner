import { createCorsOptions } from './cors.config';

describe('createCorsOptions', () => {
  it('exposes the bearer token response header for the configured origin', () => {
    // D-23: the cross-origin SPA reads Better Auth bearer tokens from this header.
    const options = createCorsOptions('https://my.kidplanner.app');
    let result: [Error | null, boolean | undefined] | undefined;

    options.origin?.('https://my.kidplanner.app', (error, allow) => {
      result = [error, allow];
    });

    expect(result).toEqual([null, true]);
    expect(options.exposedHeaders).toEqual(['set-auth-token']);
    expect(options.allowedHeaders).toEqual(['Authorization', 'Content-Type']);
    expect(options.credentials).toBe(false);
  });
});
