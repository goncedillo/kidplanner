import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

export function createCorsOptions(frontendOrigin: string): CorsOptions {
  // D-23: no cookies; only the configured frontend may use the bearer API.
  return {
    origin: (
      origin: string | undefined,
      callback: (error: Error | null, allow?: boolean) => void,
    ) => {
      callback(null, !origin || origin === frontendOrigin);
    },
    allowedHeaders: ['Authorization', 'Content-Type'],
    exposedHeaders: ['set-auth-token'],
    credentials: false,
  };
}
