import { Module } from '@nestjs/common';
import { AUTH_CONFIG, authProviders } from './auth.service';
import { loadAuthConfig } from './auth.config';
import { EMAIL_TRANSPORT, ScalewayEmailTransport } from './email-transport';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { SessionController } from './session.controller';

@Module({
  controllers: [AuthController, SessionController],
  providers: [
    { provide: AUTH_CONFIG, useFactory: loadAuthConfig },
    {
      provide: EMAIL_TRANSPORT,
      inject: [AUTH_CONFIG],
      useFactory: (config: ReturnType<typeof loadAuthConfig>) =>
        new ScalewayEmailTransport(config),
    },
    ...authProviders,
    AuthGuard,
  ],
  exports: [AUTH_CONFIG, EMAIL_TRANSPORT, ...authProviders, AuthGuard],
})
export class AuthModule {}
