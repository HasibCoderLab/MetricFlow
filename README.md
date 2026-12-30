# MetricFlow

MetricFlow is a YouTube analytics management platform. This repository contains the foundation milestone: Google sign-in with read-only YouTube access, encrypted credential storage, and a minimal protected dashboard.

> **Status:** Foundation scaffold. The app signs users in and stores their Google authorization. It does not fetch or display YouTube analytics yet.

## Table of contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Quick start](#quick-start)
- [Environment variables](#environment-variables)
- [Google Cloud setup](#google-cloud-setup)
- [Neon PostgreSQL setup](#neon-postgresql-setup)
- [Authentication flow](#authentication-flow)
- [Database](#database)
- [Routes](#routes)
- [Project structure](#project-structure)
- [Scripts](#scripts)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Deployment](#deployment)
- [Future scope](#future-scope)

## Overview

This milestone makes one flow work: a user signs in with Google, grants read-only YouTube access, and reaches a protected dashboard. The dashboard shows the user's Google profile, the granted scopes, and a clear "not enabled" state for analytics.

Website sign-in and YouTube permission are one flow in this version. A separate "Connect YouTube" flow is not included yet.

### Included

- Public homepage with Google sign-in
- Google OAuth 2.0 authorization-code flow with PKCE, state, and nonce checks
- Read-only scopes: `youtube.readonly` and `yt-analytics.readonly`
- Prisma models for users, Google accounts, encrypted OAuth credentials, and sessions
- AES-256-GCM encryption for stored Google tokens
- Opaque session tokens stored as hashes in the database
- Protected `/dashboard` with sign out
- Loading and error states
- Initial SQL migration for Neon PostgreSQL

### Not included yet

- YouTube channel linking
- YouTube Data API or YouTube Analytics API requests
- Analytics collection, storage, charts, or synchronization
- Background jobs, cron, or scheduled sync
- Token refresh or automatic reconnect jobs
- CI/CD, Excel, Google Sheets, MCP, or AI features
- Automated tests

The dashboard never shows fake metrics.

## Architecture

```text
Browser
   │  HTTPS
   ▼
Next.js App Router (Node.js runtime)
   ├── /                         Public homepage
   ├── /dashboard                Protected by a database session
   ├── /api/auth/google          Starts OAuth and sets a short-lived cookie
   ├── /api/auth/google/callback Exchanges the code and creates a session
   └── Server action             Signs out and deletes the session
          │
          ├──► Google OAuth 2.0
          │      Token exchange, ID token verification, grant revocation
          │
          └──► Prisma + Neon adapter
                 │
                 ▼
              Neon PostgreSQL
```

Server code owns all secrets, Google tokens, and database access. Browser code receives only a random session cookie and safe profile data.

## Tech stack

| Layer | Tools |
| --- | --- |
| Framework | Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 5.9.3 (strict mode) |
| Styling | Tailwind CSS 4.3.3 |
| Database | Neon PostgreSQL, Prisma ORM 7.10.1, `@prisma/adapter-neon` 7.10.1, `@neondatabase/serverless` 1.2.2 |
| Authentication | Google OAuth 2.0, `jose` 6.3.1, `zod` 4.6.7 |
| Runtime | Node.js 22.12 or newer (Node.js 24 recommended) |
| Package manager | pnpm 11.29.1 |

## Prerequisites

- Node.js 22.12 or newer.
- pnpm 11.29.1. The version is pinned in `package.json`.
- A Google Cloud project where you can create an OAuth client.
- A Neon account and PostgreSQL database.
- OpenSSL, or another secure way to generate random keys.

Use pnpm for every command in this repository. Do not use npm or yarn.

## Quick start

1. Install dependencies.

   ```bash
   pnpm install
   ```

   `postinstall` runs `prisma generate`. The generated client goes to `src/generated/prisma` and is git-ignored.

2. Create your local environment file.

   ```bash
   cp .env.example .env
   ```

3. Fill `.env`. Use [Environment variables](#environment-variables), [Google Cloud setup](#google-cloud-setup), and [Neon PostgreSQL setup](#neon-postgresql-setup).

4. Apply the committed database migration.

   ```bash
   pnpm db:deploy
   ```

5. Start the development server.

   ```bash
   pnpm dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) and select **Continue with Google**.

If a required variable is missing or invalid, the homepage shows a safe error message. The server log names the invalid variables but does not print their values.

## Environment variables

Copy `.env.example` to `.env`, then set these values:

| Variable | Required | Format | Purpose |
| --- | --- | --- | --- |
| `APP_URL` | Yes | `http://localhost:3000` or `https://app.example.com` | Public origin of the app. It must match the Google OAuth redirect URI origin. No path, query, or hash. |
| `DATABASE_URL` | Yes | `postgresql://...` | Neon connection string used by the app at runtime. Include `sslmode=require`. The pooled Neon URL is recommended. |
| `DIRECT_URL` | No | `postgresql://...` | Non-pooled Neon connection string used only by Prisma CLI migrations. Falls back to `DATABASE_URL` when omitted. |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID | Web application client ID from Google Cloud. |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret | Web application client secret from Google Cloud. |
| `AUTH_SECRET` | Yes | At least 32 characters | Derives the encryption key for the short-lived OAuth transaction cookie. |
| `TOKEN_ENCRYPTION_KEY` | Yes | Standard base64 of exactly 32 bytes | Encrypts Google access and refresh tokens before storage. |

Generate the two secrets separately:

```bash
# AUTH_SECRET
openssl rand -base64 32

# TOKEN_ENCRYPTION_KEY
openssl rand -base64 32
```

Do not reuse one value for both variables. Do not commit `.env`.

If you change `TOKEN_ENCRYPTION_KEY` later, existing stored Google tokens can no longer be decrypted. If you change `AUTH_SECRET`, any sign-in attempt that is already in progress fails and must restart.

## Google Cloud setup

Use the [Google Cloud Console](https://console.cloud.google.com/) to create the OAuth client. Console labels can change, but the steps are:

1. Create or select a Google Cloud project.
2. Open **APIs & Services > Library** and enable:
   - **YouTube Data API v3**
   - **YouTube Analytics API**
3. Open the **OAuth consent screen** settings.
   - Set the app name, support email, and developer contact email.
   - Add the scopes listed below.
   - While the app is in **Testing** mode, add the Google accounts you will use as test users.
4. Open **APIs & Services > Credentials** and create an **OAuth client ID** of type **Web application**.
5. Add an authorized redirect URI that matches `APP_URL` exactly:

   | Environment | Authorized redirect URI |
   | --- | --- |
   | Local | `http://localhost:3000/api/auth/google/callback` |
   | Production | `https://your-domain.example/api/auth/google/callback` |

6. Copy the client ID and client secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

### Requested scopes

| Scope | Why the app asks for it | Callback check |
| --- | --- | --- |
| `openid` | Gets a stable Google subject ID and a signed ID token. | Required in the token response. |
| `email` | Gets the user's verified email address. | The ID token must include an email. |
| `profile` | Gets the display name and avatar URL. | Optional data. |
| `https://www.googleapis.com/auth/youtube.readonly` | Allows read-only access to YouTube Data API resources. | Required in the token response. |
| `https://www.googleapis.com/auth/yt-analytics.readonly` | Allows read-only access to YouTube Analytics reports. | Required in the token response. |

The app asks for offline access with `prompt=consent` so Google can return a refresh token. If the user does not grant both YouTube scopes, the callback revokes the grant and returns a `youtube_scope_required` error.

For a public app, Google may require OAuth verification because these YouTube scopes are sensitive. The redirect URI in Google Cloud must match `APP_URL` plus `/api/auth/google/callback` exactly. Changing `APP_URL` requires updating the redirect URI and restarting the app.

## Neon PostgreSQL setup

1. Create a project and database in the [Neon Console](https://console.neon.tech/).
2. Copy the **pooled** connection string and set it as `DATABASE_URL`. Include `sslmode=require` if it is missing.
3. Optional but recommended: copy the **direct** (non-pooled) connection string and set it as `DIRECT_URL`. Prisma CLI migrations use it when present.
4. Apply the committed migration:

   ```bash
   pnpm db:deploy
   ```

The app does not run migrations on startup. You must run migrations yourself.

### Schema changes during development

1. Edit `prisma/schema.prisma`.
2. Create and apply a migration against your development database:

   ```bash
   pnpm db:migrate
   ```

3. Commit the new files under `prisma/migrations/`.

Use `pnpm db:deploy` for shared or production databases. `pnpm db:push` skips migration files and is for short-lived prototypes only.

The initial migration is `prisma/migrations/20261230000000_init/migration.sql`.

## Authentication flow

1. The user selects **Continue with Google** and opens `GET /api/auth/google`.
2. The server creates a random state value, nonce, and PKCE verifier. PKCE is a one-time code check that ties the callback to this browser.
3. The server stores those values in an encrypted, authenticated cookie named `metricflow_oauth_tx`. The cookie lasts 10 minutes and is limited to `/api/auth/google`.
4. The browser goes to Google with the read-only scopes, offline access, `prompt=consent`, and a SHA-256 PKCE challenge.
5. Google redirects to `/api/auth/google/callback` with an authorization code and state.
6. The callback checks the rate limit, decrypts the transaction cookie, and compares the state in constant time.
7. The server exchanges the code with Google using the client secret and PKCE verifier. Tokens never pass through the browser.
8. The callback checks the granted scopes. `openid` and both YouTube scopes must be present.
9. The server verifies the Google ID token with Google's public signing keys. It checks the signature, issuer, audience, nonce, authorized party when present, and verified email.
10. One database transaction upserts the user, Google account, encrypted credential, and a new session.
11. The browser receives a random session token in a cookie. The database stores only its SHA-256 hash.
12. The browser goes to `/dashboard`. Without a valid session, `/dashboard` redirects to `/`.

### Cookies

| Cookie | Content | Lifetime | Path | Flags |
| --- | --- | --- | --- | --- |
| `metricflow_oauth_tx` | Encrypted state, nonce, and PKCE verifier | 10 minutes | `/api/auth/google` | `HttpOnly`, `SameSite=Lax`, `Secure` when `APP_URL` uses HTTPS |
| `metricflow_session` | Random session token | 30 days | `/` | `HttpOnly`, `SameSite=Lax`, `Secure` when `APP_URL` uses HTTPS |

### Reconnecting and signing out

- Signing in again replaces the stored access token, scopes, token type, and expiry.
- If Google returns a new refresh token, the stored refresh token is replaced.
- If Google omits a new refresh token, the existing encrypted refresh token is kept.
- Sign out deletes the current database session and clears the session cookie.
- Sign out does not revoke the Google grant or delete the stored `OAuthCredential`. A future Disconnect YouTube flow must handle revocation and credential deletion.
- Access token refresh is not implemented yet. No feature uses the stored Google tokens at this stage.

## Database

The schema is in `prisma/schema.prisma`.

| Model | Purpose | Key rules |
| --- | --- | --- |
| `User` | Google profile and account owner. | Unique `email`. Cascades to accounts and sessions. |
| `Account` | One Google identity linked to a user. | Unique on `(provider, providerAccountId)`. Indexed by `userId`. Cascades to the credential. |
| `OAuthCredential` | One encrypted Google credential per account. | Unique `accountId`. Stores encrypted access and refresh tokens, granted scopes, token type, and expiry. Indexed by `expiresAt`. |
| `Session` | One active browser session. | Unique `tokenHash`. Indexed by `userId` and `expiresAt`. Cascades from the user. |

### Protection used

- **OAuth tokens:** AES-256-GCM with a random 12-byte IV. The Google subject ID is used as additional authenticated data, so ciphertext cannot be moved to another account.
- **Session tokens:** 32 random bytes. The browser holds the raw token. The database holds only a SHA-256 hash.
- **Refresh tokens:** Stored encrypted when Google returns them. The column is nullable because Google can omit the refresh token.
- **Deletes:** Deleting a user removes accounts and sessions. Deleting an account removes its credential.

## Routes

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Homepage, sign-in entry, and safe auth error messages |
| `GET` | `/dashboard` | Protected | Account and YouTube scope status |
| `GET` | `/api/auth/google` | Public | Starts Google OAuth and sets the transaction cookie |
| `GET` | `/api/auth/google/callback` | Public | Validates the callback and creates the session |

Sign out shows a confirmation pop-up. Click Yes to finish, or No (or close the pop-up) to stay. The pop-up closes with Escape or by clicking the page. It opens with a short animation.

Sign out uses a Next.js server action in `src/app/actions/auth.ts`. It is not a public page route.

## Project structure

```text
.
├── prisma/
│   ├── migrations/
│   │   ├── 20261230000000_init/migration.sql
│   │   └── migration_lock.toml
│   └── schema.prisma              Database models
├── prisma7.config.ts              Prisma CLI config and optional DIRECT_URL
├── next.config.ts                 Security headers and Turbopack CSS rule
├── .env.example                   Environment template
├── src/
│   ├── app/
│   │   ├── actions/auth.ts        Sign out server action
│   │   ├── api/auth/google/
│   │   │   ├── route.ts           OAuth start
│   │   │   └── callback/route.ts  OAuth callback
│   │   ├── dashboard/
│   │   │   ├── layout.tsx         Protected shell and navigation
│   │   │   ├── page.tsx           Overview page
│   │   │   └── loading.tsx        Loading skeleton
│   │   ├── error.tsx              Error boundary
│   │   ├── globals.css            Tailwind theme and base styles
│   │   ├── icon.svg               App icon
│   │   ├── layout.tsx             Root metadata and layout
│   │   └── page.tsx               Public homepage
│   ├── components/
│   │   ├── icons.tsx              Inline SVG icons
│   │   └── sign-out-button.tsx    Client sign-out with a Yes/No confirmation pop-up
│   ├── generated/prisma/          Generated client, git-ignored
│   └── lib/
│       ├── auth.ts                Sessions and current-user lookup
│       ├── auth-errors.ts         Safe auth error messages
│       ├── crypto.ts              OAuth token encryption and decryption
│       ├── env.ts                 Server environment validation
│       ├── format.ts              Display helpers
│       ├── google-oauth.ts        OAuth state, token exchange, ID token checks
│       ├── prisma.ts              Lazy Prisma client with Neon adapter
│       └── rate-limit.ts          Per-instance auth rate limiter
└── package.json
```

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Generate Prisma Client and build for production |
| `pnpm start` | Start the production server |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Run TypeScript with no emit |
| `pnpm db:generate` | Generate Prisma Client |
| `pnpm db:deploy` | Apply committed migrations to the configured database |
| `pnpm db:migrate` | Create and apply a development migration |
| `pnpm db:push` | Push the schema without a migration, for prototypes only |
| `pnpm db:studio` | Open Prisma Studio |
| `pnpm run postinstall` | Run Prisma Client generation manually |

## Security

### Implemented

- **Server-side secrets:** Google credentials, tokens, and encryption keys use server-only modules. No secret uses a `NEXT_PUBLIC_` name.
- **OAuth protection:** State, nonce, and PKCE verifier live in an encrypted cookie. State comparison uses constant-time comparison. The callback validates the Google ID token signature, issuer, audience, nonce, and email verification.
- **Scope enforcement:** The callback requires `openid` and both YouTube read-only scopes. It revokes the grant if the scopes are missing or if a later step fails after token exchange.
- **Token storage:** Access and refresh tokens are encrypted with AES-256-GCM before storage.
- **Sessions:** Session tokens are random, HTTP-only, and stored only as hashes. Cookies use `SameSite=Lax` and `Secure` on HTTPS.
- **Route protection:** `/dashboard` reads the database session on the server. The app never trusts a client-supplied user ID.
- **Safe errors:** Routes return short error codes. Server logs contain error codes or names, not tokens, secrets, or raw provider responses.
- **Input checks:** OAuth responses and environment values are validated with `zod`.
- **Headers:** Responses include `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and a restrictive `Permissions-Policy`. `X-Powered-By` is disabled.
- **Rate limits:** Auth start allows 20 requests per minute. The callback allows 60 requests per minute. Limits are keyed by client identifier and kept in memory per server instance.

### Known limits

- Rate limits are not shared across server instances. Use a shared store before you depend on strict global limits.
- No Content-Security-Policy header is set yet.
- Token refresh is not implemented.
- Sign out does not revoke Google access or delete stored credentials.
- No automated test suite is included.

## Troubleshooting

| Symptom | Likely cause | What to do |
| --- | --- | --- |
| Homepage shows "Google sign-in is not configured yet" | One or more required environment variables are missing or invalid. | Read the server log for the variable names. Fix `.env`, then restart `pnpm dev`. |
| Google shows `redirect_uri_mismatch` | The redirect URI in Google Cloud does not match `APP_URL`. | Set the authorized redirect URI to `<APP_URL>/api/auth/google/callback` exactly. Remove any path or trailing slash from `APP_URL` and restart the app. |
| Homepage shows "Google sign-in was cancelled" | The user closed the consent screen, or Google blocked the request. | Try again. In Testing mode, add the Google account as a test user. |
| Homepage shows "YouTube read-only access is required" | The user did not grant one or both YouTube scopes. | Remove MetricFlow access in the Google Account permissions page, sign in again, and keep both YouTube permissions checked. |
| Homepage shows "Your sign-in attempt expired" | The transaction cookie is missing, blocked, expired after 10 minutes, or does not match the state. | Start sign-in again. Allow cookies for the site. Check that `APP_URL` uses the same scheme as the site. |
| Homepage shows "Too many sign-in attempts" | The in-memory rate limit was hit for this client. | Wait one minute and try again. |
| Homepage shows "Google sign-in failed" | Token exchange, ID token checks, grant revocation, or a database write failed. | Check the server log for a safe error code or error name. Check the Google client values and the Neon connection. |
| `Cannot find module` for the Prisma client | The generated client is missing. | Run `pnpm db:generate` or `pnpm install`. |
| Database connection or migration errors | Bad `DATABASE_URL`, missing SSL, or an unapplied migration. | Use the Neon connection string with `sslmode=require`. Run `pnpm db:deploy` against that database. |
| Dashboard redirects back to `/` | The session cookie is missing, expired, or does not match a database session. | Sign in again. If it repeats, confirm the app connects to the same database where the session was created. |

## Deployment

Before you deploy:

- [ ] Use HTTPS. Set `APP_URL` to the public HTTPS origin.
- [ ] Set every required environment variable in the hosting platform.
- [ ] Use unique values for `AUTH_SECRET` and `TOKEN_ENCRYPTION_KEY`.
- [ ] Add the production redirect URI to the Google OAuth client.
- [ ] Complete Google OAuth verification if Google requires it for your app.
- [ ] Use Node.js 22.12 or newer.
- [ ] Run `pnpm db:deploy` against the production database.
- [ ] Use a shared rate-limit store if the deployment runs multiple instances.
- [ ] Review the [Known limits](#known-limits) before a public launch.

Build and start commands:

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

`postinstall` and `pnpm build` both generate Prisma Client. No CI/CD workflow is included.

## Future scope

These items are planned for later milestones and are not part of this scaffold:

- Separate Connect YouTube flow and multiple connected channels
- YouTube Data API and YouTube Analytics API data collection
- Historical channel and video analytics
- Scheduled synchronization with retries and quota handling
- Google access token refresh and reconnection
- Excel and Google Sheets integration
- REST API access for external sites
- AI analytics assistant
- MCP server integration
