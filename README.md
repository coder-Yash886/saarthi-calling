# Saarthi Calling

Telecalling CRM built with Next.js 16 (App Router, Cache Components), Prisma, PostgreSQL, and NextAuth-free custom auth (password, email OTP, Google OAuth).

## Features

- Password signup/login with bcrypt hashing and HTTP-only JWT sessions
- Email OTP login (6-digit codes, SHA-256 hashed in DB, 10-minute expiry, 5-attempt limit)
- Forgot-password flow with email OTP verification and password reset
- Google OAuth 2.0 (redirect + One Tap ID token) with CSRF state cookie
- Protected dashboard (`/dashboard/*`) via `src/proxy.ts`
- CRM APIs and dashboard views for leads, follow-ups, calls, pipeline, team analytics, and profile
- Contact inquiry endpoint with email notification
- Vitest route/unit test suite

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example` and fill in real values:

```bash
cp .env.example .env
```

Required variables:

- `DATABASE_URL`, `DIRECT_URL` — PostgreSQL connection strings (the app uses the `saarthi_calling` schema)
- `JWT_ACCESS_SECRET` — required; there is no hardcoded fallback
- `NEXT_PUBLIC_APP_URL` — app base URL, e.g. `http://localhost:3000` locally or your production URL
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — for Google sign-in (add `<base>/api/auth/google/callback` as an authorized redirect URI in Google Cloud Console)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_NAME` — required for email OTP delivery
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_USER_PASSWORD` — required for seeding accounts

3. Apply Prisma migrations and seed demo data:

```bash
npx prisma migrate deploy
npm run prisma:seed
```

4. Run the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification

```bash
npm test
npm run lint
npm run build
```

- `GET /api/health` reports database connectivity plus `googleOAuthConfigured`, `emailOtpConfigured`, and `jwtConfigured`.
- OTP emails are sent through the configured SMTP server. In production (`NODE_ENV=production`), phone OTP requests are rejected with a clear error because no SMS gateway is integrated; use email OTP instead.
- In local development only, phone OTP requests return a `devOtp` preview code (never returned in production).

## Production notes (Vercel)

- Set all environment variables from `.env.example` in the Vercel project (use the production URL for `NEXT_PUBLIC_APP_URL` and add the production callback URI to Google Cloud Console).
- Make sure the Vercel production branch contains the backend/API routes (`src/app/api/**`). If the deployed site returns 404 for `/api/health`, the deployed branch is missing the backend commits.
- Database migrations must be applied to the production database before first use.
- Email OTP delivery requires valid SMTP credentials in the Vercel environment.
