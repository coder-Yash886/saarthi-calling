# Saarthi Calling — Operational Runbook & Compliance Notes

## 1. Tenancy Model
- **Current model**: Single-workspace (`sc_accounts`, `sc_roles`, `sc_leads`, `sc_campaigns`, `sc_calls`, `sc_sarvam_attempts`).
- **Role enforcement**:
  - `Admin`: Full workspace access, team approval/role assignment, retention deletion, audit log access (`/api/calling/audit`).
  - `Manager`: Lead/campaign creation, state transitions, deletion, follow-ups.
  - `Calling Agent`: Lead/call viewing, follow-ups, status/consent updates; denied `team`, `campaign`, `state`, `delete_lead`, `delete_campaign`, `retention_delete`, and `audit` (`403`).
- Multi-tenant customer isolation (per-organization `workspace_id` scoping) is **not** implemented yet and is required before onboarding multiple separate customer organizations onto one database.

## 2. Database Setup, Backup & Restore
- **Schema**: Apply `database/schema.sql` once (or let `ensureSchema()` auto-create missing tables on first request).
- **Backup**:
  ```bash
  mysqldump --single-transaction --routines --triggers -h <HOST> -u <USER> -p <DB> > backup_$(date +%F_%H%M).sql
  ```
- **Restore**:
  ```bash
  mysql -h <HOST> -u <USER> -p <DB> < backup_YYYY-MM-DD_HHMM.sql
  ```

## 3. Monitoring & Rollback
- **Health endpoint**: `GET /api/health/database` returns `200 {"status":"connected"}` when MySQL is reachable and schema is ready, or `503 {"status":"unavailable"}`.
- **Audit logs**: `GET /api/calling/audit` (Admin only) returns the latest 100 security/data mutations from `sc_audit_logs`.
- **Rollback**: Redeploy previous release tag and restore pre-migration `mysqldump` snapshot if schema changes were applied.

## 4. Environment Variables
- `DATABASE_URL`, `MYSQL_SSL`
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_NAME`
- `ADMIN_BRIDGE_KEY`, `EXTENSION_API_KEY`, `MEETSYNC_API_KEY`, `CALLING_INGEST_TOKEN`
- `SARVAM_WEBHOOK_SECRET`

## 5. Regulatory & External Owner Actions
- **TRAI TCCCPR**: Eligibility endpoint checks DND (`sc_sarvam_attempts.do_not_call=1`), recorded consent (`sc_leads.consent=1`), and reports IST calling window (`09:00-21:00 IST`). Carrier DLT registration and provider-side enforcement must be verified by the owner/counsel.
- **DPDP Act & Healthcare**: `action: "retention_delete"` supports Admin-triggered deletion of lead + attempt records by phone. Legal counsel must approve privacy notices, AI disclosure scripts, recording retention periods, and hospital clinical escalation boundaries before production launch.
