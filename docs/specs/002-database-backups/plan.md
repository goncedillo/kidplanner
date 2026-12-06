# Plan 002: Database backups

- **Spec**: [spec.md](./spec.md)
- **Status**: draft
- **ADRs**: D-12, D-18, D-19, D-24, D-26

## Technical approach

A GitHub Actions workflow runs daily at 03:00 UTC. It fetches the direct database URL from GCP Secret Manager through Workload Identity Federation (D-26), runs `pg_dump -Fc --no-owner --no-privileges` inside a `postgres:17` container against the direct Neon endpoint (D-18), encrypts the dump with `age` and uploads it to a private Cloudflare R2 bucket with `jurisdiction = "eu"` through the S3-compatible API (D-12, D-19).

The R2 bucket has a lifecycle rule that deletes every object older than 30 days. A separate monthly workflow restores the latest dump into a `postgres:17` service container in the runner and runs sanity counts.

## Affected projects

- `.github/workflows/`: daily backup and monthly restore-test workflows.
- `infra/`: R2 bucket, lifecycle rule and credentials through OpenTofu (D-24).
- No changes to `apps/` or `libs/`.

## Domain model changes

None.

## API changes

None.

## Data and migrations

None. This spec depends on the connection strings from D-18 (`DATABASE_URL`, `DIRECT_DATABASE_URL`).

## Infrastructure and secrets

- R2 bucket: private, `jurisdiction = "eu"`, lifecycle `expiration = 30 days`.
- GitHub secrets: R2 endpoint, bucket name, scoped access key and secret, `age` public key.
- GCP Secret Manager: direct database URL and the `age` private key. CI reads them through WIF (D-26).
- The `infra/` scaffold does not exist yet; it must be created before applying the bucket.

## Testing plan

- Dry run of the backup workflow against a test database.
- Manual restore drill: decrypt, restore into a scratch database, compare key table counts and run `pg_restore --list`.
- Monthly scheduled restore test that fails the workflow on any restore or count error.

## Risks and open questions

- GitHub Actions disables scheduled workflows after 60 days without repository activity. The team must monitor the job; production can move to Cloud Scheduler plus a Cloud Run Job without changing the backup format.
- Losing the `age` private key makes every backup unreadable. The key must be backed up securely outside the repository.
- `pg_dump` must match or exceed the Neon PostgreSQL major version; the `postgres:17` image is pinned until the database version changes.
- The dump contains minors' data; the bucket stays private and the dump is encrypted before upload.

## Rollout

1. Create the `infra/` scaffold and the R2 bucket with its lifecycle rule (D-24).
2. Generate the `age` keypair; store the public key in the repository and the private key in Secret Manager.
3. Create the scoped R2 credentials and the GitHub secrets (D-26).
4. Add the daily workflow and run it manually once.
5. Restore the resulting backup into a scratch database.
6. Enable the monthly restore-test workflow.
