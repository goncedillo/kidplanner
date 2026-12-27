# Spec 002: Database backups

- **Status**: deferred
- **Date**: 2026-12-06
- **Owner**: Kidplanner
- **Requirements**: NFR-06, NFR-07, NFR-09
- **ADRs**: D-12, D-18, D-19, D-24, D-26

Deferred on 2026-12-26 by owner decision: no users or real data yet. Reactivate before real user data enters production; until then no backup exists beyond Neon's 6-hour history. Plan (plan.md) and tasks (tasks.md) stay as the reference.

## Problem and context

Neon Free keeps only 6 hours of restore history, which is not enough to recover from a bad migration or data loss. The database holds minors' data, so backups must stay in the EU (NFR-06) and be protected (NFR-07). D-19 defines a scheduled `pg_dump` to a private Cloudflare R2 bucket with a 30-day retention and a monthly restore test (NFR-09). D-12 leaves R2 as the preferred backup target.

## Objective

An automated, encrypted, EU-hosted database backup runs every day, old backups expire after 30 days, and a scheduled restore test proves that the latest backup can be recovered.

## User stories

- As the team, I want a daily backup, so that a bad deploy or accidental deletion loses at most 24 hours of data.
- As the team, I want backups encrypted and stored in the EU, so that minors' data stays protected and compliant.
- As the team, I want old backups deleted automatically, so that storage stays small.
- As the team, I want a restore test, so that I know the backups actually work.

## Scope

### In scope

- Daily `pg_dump` against the direct Neon endpoint, run from GitHub Actions.
- `age` encryption before upload.
- Private R2 bucket with `jurisdiction = "eu"` and a 30-day lifecycle rule.
- Monthly restore test into a scratch PostgreSQL.
- Failure visibility and documented operational caveats.

### Out of scope

- Point-in-time recovery beyond Neon's 6-hour window.
- Long-term monthly archives (can be added later).
- Backup of any resource other than the PostgreSQL database.
- Application code changes.

## Acceptance criteria

### Scenario 1: Daily backup

- **Given** the scheduled workflow and valid secrets
- **When** the daily job runs at 03:00 UTC
- **Then** it dumps the database with `pg_dump -Fc`, encrypts it with `age` and uploads it to the R2 bucket
- **And** no plaintext dump is stored anywhere

### Scenario 2: EU residency

- **Given** the R2 bucket created with `jurisdiction = "eu"`
- **When** a backup is uploaded
- **Then** the object is stored in the EU (NFR-06)

### Scenario 3: Retention

- **Given** a backup object older than 30 days
- **When** the R2 lifecycle rule runs
- **Then** the object is deleted
- **And** backups newer than 30 days are kept

### Scenario 4: Restore test

- **Given** the latest encrypted backup
- **When** the monthly restore workflow runs
- **Then** it starts a `postgres:17` container, decrypts and restores the dump
- **And** sanity counts on the key tables succeed

### Scenario 5: Failure visibility

- **Given** a failing backup or restore job
- **When** the workflow ends
- **Then** the failure is visible to the team
- **And** the 60-day GitHub Actions inactivity caveat is documented

## Documentation impact

- `requirements.md`: NFR-06, NFR-07, NFR-09 already added.
- `domain-model.md`: no change.
- `decisions.md`: D-19 accepted; no change expected unless implementation reveals a new decision.
