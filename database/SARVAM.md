# Asha dashboard handover

The supplied handover reports Hospital Calling Agent v5 as committed. Agent tests and a real end-to-end delivery remain unverified. Use the saved signed webhook as the only call-end integration. Leave the old on-end API tool disabled.

## Setup

1. Apply calling.sql on a fresh database, then sarvam.sql on the same database. Existing installations only need sarvam.sql.
2. Create a fresh signed webhook configuration in Sarvam Settings → Webhooks targeting https://calling.karyasaarthi.com/api/webhooks/sarvam. Store the entire newly generated secret in the server environment as SARVAM_WEBHOOK_SECRET. Keep it out of screenshots, Git and public variables.
3. Deploy the backend with this setting. Select the saved webhook for the campaign or inbound line. Confirm an unsigned POST returns 401. A missing secret gives 503.
4. Run playground and automated tests for Asha v5. Separately verify one authorized test campaign delivery and confirm a 200 in the provider log. Check Conversations for the attempt, outcome, phone, transcript, summary, callback and recording when available. Redelivering the same attempt should leave one row.
5. Before exporting any cohort, supply a stable user_identifier column alongside name and phone. If omitted, the importer uses phone digits. Export cohort CSV in the real-data view checks prior do-not-call flags by both phone and identifier. Also enforce the provider suppression list on existing campaigns. No real calls are initiated by this dashboard.

## Delivery contract

The receiver verifies Sarvam-Timestamp and Sarvam-Signature over the timestamp, a period, and the original bytes. It accepts a five-minute clock difference and bodies up to 2 MiB. Rejected signatures return 401, malformed signed payloads 400 and storage failures 503. Logs omit customer data.

Outbound IDs use out: plus attempt_id. Inbound IDs use in: plus interaction_id. First accepted delivery wins. A distinct retry creates a separate row. Details retain outcome, retry metadata, interaction ID, contact and facility fields, optional recording URL and summary. Transcripts prefer indic_text, falling back to en_text. Callback time is displayed as supplied. A completed connection is not automatically a resolved issue. The dashboard shows the latest 20 conversation records for the selected year. Call-end events do not stream live calls.

## Local smoke test

Use only a disposable MySQL database initialized with both SQL files. Start an isolated production build on 127.0.0.1 port 3033 with ADMIN_EMAIL=test@example.com and temporary ADMIN_PASSWORD and SARVAM_WEBHOOK_SECRET values. Run SARVAM_ISOLATED_TEST=1 node tests/sarvam.mjs with the same environment. The test inserts artificial records and never contacts Sarvam.
