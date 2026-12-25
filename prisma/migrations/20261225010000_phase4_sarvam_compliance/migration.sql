-- Phase 4: Sarvam AI Voice & TRAI Compliance tables

CREATE TABLE IF NOT EXISTS "saarthi_calling"."call_transcripts" (
  "id" TEXT NOT NULL,
  "callLogId" TEXT NOT NULL,
  "sarvamCallId" TEXT NOT NULL,
  "transcript" TEXT NOT NULL DEFAULT '',
  "language" TEXT NOT NULL DEFAULT 'hi-IN',
  "durationSeconds" INTEGER NOT NULL DEFAULT 0,
  "aiDisclosed" BOOLEAN NOT NULL DEFAULT true,
  "recordingConsent" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "call_transcripts_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "call_transcripts_callLogId_key" ON "saarthi_calling"."call_transcripts"("callLogId");
CREATE UNIQUE INDEX IF NOT EXISTS "call_transcripts_sarvamCallId_key" ON "saarthi_calling"."call_transcripts"("sarvamCallId");

CREATE TABLE IF NOT EXISTS "saarthi_calling"."consents" (
  "id" TEXT NOT NULL,
  "leadId" TEXT NOT NULL,
  "channel" TEXT NOT NULL DEFAULT 'voice',
  "consentType" TEXT NOT NULL,
  "consentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiryAt" TIMESTAMP(3),
  "source" TEXT NOT NULL DEFAULT 'web',
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "consents_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "consents_leadId_idx" ON "saarthi_calling"."consents"("leadId");

CREATE TABLE IF NOT EXISTS "saarthi_calling"."dnd_preferences" (
  "id" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "phoneNormalized" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'all',
  "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "source" TEXT NOT NULL DEFAULT 'manual',
  CONSTRAINT "dnd_preferences_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "dnd_preferences_phoneNormalized_key" ON "saarthi_calling"."dnd_preferences"("phoneNormalized");
