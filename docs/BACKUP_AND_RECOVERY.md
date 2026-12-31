# Backup and Disaster Recovery (F017)

## Daily Automated Backups
- Schedule `scripts/backup-db.sh` via cron or managed CI/CD once daily at 02:00 IST (`20:30 UTC`).
- Backups dump the `saarthi_calling` schema using `pg_dump --format=custom --schema=saarthi_calling`.
- Upload encrypted `.dump` files to object storage (S3 / R2 / GCS) with **30-day retention** and server-side encryption.

## Quarterly Restore Verification
1. Provision an isolated staging PostgreSQL database.
2. Restore the latest `.dump` file using:
   ```bash
   pg_restore --no-owner --no-acl --dbname="$STAGING_DIRECT_URL" saarthi_calling_YYYYMMDD.dump
   ```
3. Verify row counts on `users`, `leads`, `call_logs`, `follow_ups`, and `audit_logs`, and run `GET /api/health`.

## Pre-Migration Safety
- Always take a manual `pg_dump` snapshot before running `npx prisma migrate deploy` on production.
