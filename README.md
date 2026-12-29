This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## MySQL setup

1. Create a MySQL database named `saarthi_calling` and a dedicated user with access to it.
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL` to your connection URL. Keep this file private. Set `MYSQL_SSL=true` for a TLS-enabled hosted database.
3. Restart the Next.js server and visit `/api/health/database`. A connected database returns HTTP 200. Missing or invalid configuration returns HTTP 503.

The server-side pool is available through `getDatabase()` in `src/lib/db.ts`. Use parameterized queries for user input. Dashboard sign-in uses server-side admin credentials and MySQL sessions.

### Hostinger MySQL

In hPanel, open Websites → Manage site → Databases and copy the Host, Port, Database and Username from the Connection card. For a deployment outside Hostinger, allow the application's public IP under External connections → Allow IP. Prefer a specific IP. Use the hostname shown there and set `MYSQL_SSL=true` when TLS is supported. For an app running on the same hosting server, Hostinger documents `localhost` as the database host.

Set `DATABASE_URL` in the app's private environment using `mysql://USERNAME:URL_ENCODED_PASSWORD@HOST:3306/DATABASE`. Restart and check `/api/health/database`.

### Hostinger deployment

Use Node.js 22, npm, build command `npm run build` and start command `npm start`.
The build script sets `NODE_ENV=production` for Next.js and uses Webpack with the
version-matched SWC WASM fallback when native SWC cannot load. Keep
`package-lock.json` in Git and use `npm ci` for a clean install.

Remove any `NODE_ENV=development` setting from Hostinger's environment variables.
Set `DATABASE_URL` privately in hPanel. Confirm the GitHub repository and
`master` branch in Hostinger match this project, then redeploy and check the
new commit ID in Deployments.

### Calling dashboard

Apply `database/calling.sql` once on an empty MySQL database. Provide a private
`ADMIN_EMAIL` and unique `ADMIN_PASSWORD` in the server environment. The
dashboard reads call activity every 10 seconds. The dialer and other legacy
CRM pages still use their existing data sources.

To supply call records, configure a private `CALLING_INGEST_TOKEN` (at least 32
characters) and have a trusted provider adapter send authenticated JSON to
`POST /api/calling/events` with `Authorization: Bearer <token>`. Send the
complete snapshot for each update, including a stable string `id`, `agent`,
`caller`, UTC ISO timestamps `startedAt` and `updatedAt` ending in Z, and
`status` (listening, understanding, responding, resolved, escalated or missed).
Optional `transcript` is a list of [speaker, message] pairs with speaker
`caller` or `agent`. Optional `scores` contains five numbers from 0 to 100
for understanding, speed, accuracy, resolution and response, in order.
Live status requires updates at least every 90 seconds. Reporting uses IST.
Training notes are saved for human review. They do not retrain a model.

### Account registration
Apply `database/accounts.sql` once after `database/calling.sql` before deploying
registration. New registrations remain pending until a trusted administrator
verifies the email and approves access in MySQL:
`UPDATE sc_accounts SET approved=1 WHERE email='verified@example.com';`
Approval grants access to the shared calling workspace. Revoke approval to
block subsequent requests. Configure edge rate limits for registration and
sign-in before exposing them publicly. Existing environment-based admin login
continues to work after the migration.

### Operations workspace
Run database/calling.sql, accounts.sql, sarvam.sql and workspace.sql (all in database/) before enabling the workspace. The latter three scripts are additive. Sessions for registered users use sc_member_sessions. The environment admin can verify identities and grant or revoke access in Team. Approved members share one workspace. Managers and admins manage manual campaign queues. These queues use live lead status and recorded consent, and do not control provider campaigns. Reminders are in-app only. Subscription usage estimates use Samvaad duration received this UTC month.
