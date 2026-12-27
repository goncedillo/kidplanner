# Tasks 002: Database backups

Status: deferred (2026-12-26). Do not start until reactivated.

- **Spec**: [spec.md](./spec.md)
- **Plan**: [plan.md](./plan.md)

Ordered checklist. Each task references what it implements.

Backup work from spec 010 T10 is now tracked here (deferred), owner decision 2026-12-27.

## Tasks

- [ ] T01 Create the `infra/` scaffold needed for the backup resources (D-24, NFR-08)
- [ ] T02 Define the private R2 bucket with `jurisdiction = "eu"` (D-12, NFR-06)
- [ ] T03 Define the R2 lifecycle rule that expires objects after 30 days (D-19, NFR-09)
- [ ] T04 Generate the `age` keypair; commit the public key and store the private key in Secret Manager (D-19)
- [ ] T05 Create the scoped R2 credentials as GitHub secrets (D-26)
- [ ] T06 Add the daily workflow: fetch the DB URL via WIF, `pg_dump`, encrypt and upload (D-18, D-19, D-26)
- [ ] T07 Document the 60-day GitHub Actions inactivity caveat and how to move to Cloud Scheduler (D-19)
- [ ] T08 Add the monthly restore-test workflow with sanity counts (D-19, NFR-09)
- [ ] T09 Run a manual backup and restore drill end to end (NFR-09)
- [ ] T10 Update docs and close the spec

## Verification

- [ ] `pnpm format:check`
- [ ] Manual backup workflow run succeeds
- [ ] Manual restore drill succeeds
- [ ] Docs updated and listed
