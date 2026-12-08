/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { json, urlencoded, type Express } from 'express';
import { AppModule } from './app/app.module';
import { AUTH_CONFIG } from './modules/auth/auth.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const config = app.get(AUTH_CONFIG);
  const expressApp: Express = app.getHttpAdapter().getInstance();
  expressApp.use('/api', (request, response, next) => {
    if (request.path.startsWith('/auth')) {
      next();
      return;
    }
    json()(request, response, (jsonError) => {
      if (jsonError) {
        next(jsonError);
        return;
      }
      urlencoded({ extended: true })(request, response, next);
    });
  });
  // D-23: no cookies; only the configured frontend may use the bearer API.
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
  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);
  const port = process.env.PORT || 3000;
  await app.listen(port);
  // Set when Nx waits for this server to be ready
  if (process.env.NX_READY_SIGNAL_SOCKET) {
    try {
      // Function keeps TypeScript and bundlers from rewriting or bundling the import
      const load = new Function('s', 'return import(s)') as (
        s: string,
      ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
      (await load('@nx/js/ready-signal')).emitReadySignal(app.getHttpServer());
    } catch {
      // @nx/js isn't installed
    }
  }
  Logger.log(
    `🚀 Application is running on: http://localhost:${port}/${globalPrefix}`,
  );
}

bootstrap();
