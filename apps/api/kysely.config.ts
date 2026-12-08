import { PostgresDialect } from 'kysely';
import { defineConfig } from 'kysely-ctl';
import { Pool } from 'pg';
import path from 'node:path';

const connectionString = process.env.DIRECT_DATABASE_URL;

if (!connectionString) {
  throw new Error('DIRECT_DATABASE_URL is required for migrations');
}

export default defineConfig({
  dialect: new PostgresDialect({
    pool: new Pool({ connectionString }),
  }),
  migrations: {
    migrationFolder: path.join(__dirname, 'migrations'),
    getMigrationPrefix: () =>
      new Date().toISOString().replace(/[-:.TZ]/g, '') + '_',
  },
});
