-- Master Backend Hardening Migration (Phases 0-3)
-- Review and back up production database before running `prisma migrate deploy`.

-- 1. Role enum
DO $$ BEGIN
  CREATE TYPE "saarthi_calling"."Role" AS ENUM ('ADMIN', 'MANAGER', 'TELECALLER');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Users: role enum, isActive, sessionVersion
ALTER TABLE "saarthi_calling"."users"
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "sessionVersion" INTEGER NOT NULL DEFAULT 1;

ALTER TABLE "saarthi_calling"."users"
  ALTER COLUMN "role" DROP DEFAULT,
  ALTER COLUMN "role" TYPE "saarthi_calling"."Role"
  USING (
    CASE UPPER(TRIM("role"))
      WHEN 'ADMIN' THEN 'ADMIN'::"saarthi_calling"."Role"
      WHEN 'MANAGER' THEN 'MANAGER'::"saarthi_calling"."Role"
      ELSE 'TELECALLER'::"saarthi_calling"."Role"
    END
  ),
  ALTER COLUMN "role" SET DEFAULT 'TELECALLER'::"saarthi_calling"."Role";

-- 3. Leads: phoneNormalized, DateTime columns, soft delete
ALTER TABLE "saarthi_calling"."leads"
  ADD COLUMN IF NOT EXISTS "phoneNormalized" TEXT,
  ADD COLUMN IF NOT EXISTS "lastContactAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "nextFollowUpAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3),
  ALTER COLUMN "assignedTo" SET DEFAULT '';

CREATE UNIQUE INDEX IF NOT EXISTS "leads_phoneNormalized_key" ON "saarthi_calling"."leads"("phoneNormalized");
CREATE INDEX IF NOT EXISTS "leads_deletedAt_idx" ON "saarthi_calling"."leads"("deletedAt");

-- 4. CallLogs: connected flag, idempotencyKey, createdAt index
ALTER TABLE "saarthi_calling"."call_logs"
  ADD COLUMN IF NOT EXISTS "connected" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "idempotencyKey" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "call_logs_idempotencyKey_key" ON "saarthi_calling"."call_logs"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "call_logs_createdAt_idx" ON "saarthi_calling"."call_logs"("createdAt");

-- Backfill connected flag on existing CallLogs
UPDATE "saarthi_calling"."call_logs"
SET "connected" = ("disposition" NOT IN ('not-reachable', 'busy', 'no-answer', 'failed', 'voicemail'));

-- 5. FollowUps: DateTime column + needsDate flag (never guess unparseable legacy strings)
ALTER TABLE "saarthi_calling"."follow_ups"
  ADD COLUMN IF NOT EXISTS "dueAtDt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "needsDate" BOOLEAN NOT NULL DEFAULT false,
  ALTER COLUMN "dueAt" SET DEFAULT '';

UPDATE "saarthi_calling"."follow_ups"
SET "needsDate" = true
WHERE "dueAtDt" IS NULL AND "status" <> 'done';

CREATE INDEX IF NOT EXISTS "follow_ups_dueAtDt_idx" ON "saarthi_calling"."follow_ups"("dueAtDt");

-- 6. ContactInquiry: 7-day TRAI consent tracking
ALTER TABLE "saarthi_calling"."contact_inquiries"
  ADD COLUMN IF NOT EXISTS "consentedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "consentExpires" TIMESTAMP(3);

-- 7. ImportBatch & AuditLog tables
CREATE TABLE IF NOT EXISTS "saarthi_calling"."import_batches" (
  "id" TEXT NOT NULL,
  "uploadedById" TEXT NOT NULL,
  "filename" TEXT NOT NULL DEFAULT 'import.csv',
  "totalRows" INTEGER NOT NULL DEFAULT 0,
  "importedCount" INTEGER NOT NULL DEFAULT 0,
  "duplicateCount" INTEGER NOT NULL DEFAULT 0,
  "errorCount" INTEGER NOT NULL DEFAULT 0,
  "errors" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "import_batches_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "import_batches_uploadedById_idx" ON "saarthi_calling"."import_batches"("uploadedById");

CREATE TABLE IF NOT EXISTS "saarthi_calling"."audit_logs" (
  "id" TEXT NOT NULL,
  "actorId" TEXT,
  "action" TEXT NOT NULL,
  "entity" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "before" JSONB,
  "after" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "audit_logs_actorId_idx" ON "saarthi_calling"."audit_logs"("actorId");
CREATE INDEX IF NOT EXISTS "audit_logs_entity_entityId_idx" ON "saarthi_calling"."audit_logs"("entity", "entityId");
CREATE INDEX IF NOT EXISTS "audit_logs_createdAt_idx" ON "saarthi_calling"."audit_logs"("createdAt");
