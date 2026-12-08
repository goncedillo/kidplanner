import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import { Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';
import { AuthDatabase } from './database.types';

export const DATABASE_POOL = Symbol('DATABASE_POOL');
export const DATABASE = Symbol('DATABASE');

@Global()
@Module({
  providers: [
    {
      provide: DATABASE_POOL,
      useFactory: () => {
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
          throw new Error('DATABASE_URL is required');
        }
        return new Pool({
          connectionString,
          max: Number(process.env.DATABASE_POOL_SIZE ?? 10),
          ssl: process.env.DATABASE_SSL === 'false' ? false : undefined,
        });
      },
    },
    {
      provide: DATABASE,
      inject: [DATABASE_POOL],
      useFactory: (pool: Pool) =>
        new Kysely<AuthDatabase>({
          dialect: new PostgresDialect({ pool }),
        }),
    },
  ],
  exports: [DATABASE_POOL, DATABASE],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(
    @Inject(DATABASE) private readonly database: Kysely<AuthDatabase>,
  ) {}

  async onApplicationShutdown() {
    await this.database.destroy();
  }
}
