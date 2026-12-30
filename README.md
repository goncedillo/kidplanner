## API integration tests

Run database-backed API integration tests against local PostgreSQL 17:

```sh
docker compose up -d --wait postgres-test
DIRECT_DATABASE_URL=postgres://kidplanner:kidplanner@localhost:55432/kidplanner_test pnpm migrate:api
TEST_DATABASE_URL=postgres://kidplanner:kidplanner@localhost:55432/kidplanner_test pnpm nx test api
```

These credentials are only for the local ephemeral test container. CI starts the same PostgreSQL version as a service, applies the migrations, and runs the affected Nx tests with `TEST_DATABASE_URL`.
