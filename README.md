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

The server-side pool is available through `getDatabase()` in `src/lib/db.ts`. Use parameterized queries for user input. The current sign-in screen remains a UI demo and is not connected to MySQL authentication.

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
