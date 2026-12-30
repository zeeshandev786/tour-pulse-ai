# TourPulse AI — Clean-Install Build & Setup Guide
**Milestone 2 Deliverable**
Prepared by: Ehtesham Ali — Full Stack / AI Engineer
Date: 2026-12-30

This guide documents how to install, build, and run TourPulse AI from a clean environment. It has been verified against the current codebase state as of Milestone 2.

---

## Prerequisites

| Requirement | Minimum Version | Notes |
|---|---|---|
| Node.js | 24.x | `node --version` to check |
| npm | 10.x | Included with Node.js 24 |
| MongoDB | 6.x+ | Local instance or MongoDB Atlas URI |
| Git | Any recent | — |

**Optional (required for Maps and routing features):**
- Google Maps Platform account with Places API (New) and Routes API enabled
- Billing enabled on the Google Cloud project

---

## 1. Clone the Repository

```bash
git clone https://github.com/Tourpulse-Ai/tour-pulse-ai.git
cd tour-pulse-ai
```

---

## 2. Install Dependencies

The project uses npm workspaces. A single install from the root installs dependencies for all packages (`packages/shared`, `apps/api`, `apps/web`).

```bash
npm install
```

Expected output: packages installed across all three workspaces with no errors.

---

## 3. Configure Environment Variables

Copy the example env file and fill in the required values:

```bash
cp .env.example apps/api/.env
```

Then open `apps/api/.env` and set the following:

### Required (application will not start without these)

| Variable | Description | Example |
|---|---|---|
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/tourpulse` |
| `JWT_ACCESS_SECRET` | JWT signing secret (32+ chars) | `openssl rand -base64 48` |
| `EMAIL_FROM` | Sender name and address | `TourPulse <no-reply@yourdomain.com>` |

### Required for access code encryption

| Variable | Description | How to generate |
|---|---|---|
| `CODES_ENCRYPTION_KEY` | 32-byte key, base64-encoded | `openssl rand -base64 32` |

> Without this key the API starts but will throw an error on any operation that reads or writes lockbox/gate codes.

### Optional — Google Maps (required for property creation and route optimisation)

| Variable | Description |
|---|---|
| `GOOGLE_MAPS_SERVER_KEY` | Server-side API key for Places + Routes API |
| `GOOGLE_MAPS_BROWSER_KEY` | Browser-side key for Maps JavaScript API |
| `GOOGLE_MAPS_MAP_ID` | Map ID for Advanced Markers |

> Without these keys, address autocomplete returns no results and property creation fails with `MAPS_NOT_CONFIGURED`. All other features remain functional.

### Optional — AI (required for AI features from Milestone 12 onwards)

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Anthropic API key — get from console.anthropic.com |
| `AI_MODEL` | Model ID (default: `claude-haiku-5-5`) |

### Optional — Email delivery

| Variable | Description |
|---|---|
| `EMAIL_PROVIDER` | `console` (dev), `resend`, or `smtp` |
| `RESEND_API_KEY` | Required if `EMAIL_PROVIDER=resend` |
| `SMTP_URL` | Required if `EMAIL_PROVIDER=smtp` |

> In development with `EMAIL_PROVIDER=console`, emails are printed to stdout instead of sent.

---

## 4. Build the Shared Package

The shared package (Zod schemas, routing optimizer) must be built before running the API or the web app:

```bash
npm --workspace @tourpulse/shared run build
```

---

## 5. Run the API (Development)

```bash
npm --workspace @tourpulse/api run dev
```

The API starts on `http://localhost:4000` by default. Watch mode is enabled — the server restarts on file changes.

Verify it is running:

```bash
curl http://localhost:4000/api/health
# Expected: {"status":"ok","db":"up","version":"..."}
```

---

## 6. Run the Frontend (Development)

In a separate terminal:

```bash
npm --workspace @tourpulse/web run dev
```

The frontend starts on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:4000`.

---

## 7. Run All Tests

```bash
npm test --workspaces
```

Expected result: **81 tests across 17 files, all passing**.

Breakdown:
- `packages/shared`: 16 tests (routing optimizer, brute-force verification, demo tour)
- `apps/api`: 55 tests (auth, tours, properties, clients, users, mileage, stats, geo, agenda, health, job)
- `apps/web`: 10 tests (date utils, TimeWindowInput, CodeReveal)

> API tests use an in-memory MongoDB instance (via `mongodb-memory-server`) — no external database required to run tests.

---

## 8. Build for Production

Build the shared package and both apps:

```bash
npm --workspace @tourpulse/shared run build
npm --workspace @tourpulse/api run build
npm --workspace @tourpulse/web run build
```

Output locations:
- `apps/api/dist/` — compiled API (ESM)
- `apps/web/dist/` — compiled frontend (static files)

---

## 9. Deployment

### Frontend — Vercel

The `vercel.json` at the project root configures a frontend-only Vercel deployment. It proxies `/api/*` requests to the Netlify-hosted API.

```json
{
  "buildCommand": "npm --workspace @tourpulse/shared run build && npm --workspace @tourpulse/web run build",
  "outputDirectory": "apps/web/dist",
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://tour-pulse-ai.netlify.app/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

**To deploy**: Import the repository in Vercel, select the root directory, and deploy. No additional configuration needed — `vercel.json` handles the build and routing.

### API — Netlify Functions

The `netlify.toml` configures the API as a Netlify Function:

```toml
[build]
  command = "npm --workspace @tourpulse/shared run build && npm --workspace @tourpulse/api run build:netlify"
  functions = "netlify/functions"
```

The `netlify/functions/api.mts` adapter wraps the Express app for Netlify's serverless function runtime.

**Environment variables** must be set in Netlify's dashboard under Site Settings → Environment Variables.

### API — Render (Alternative)

`render.yaml` is included for Render.com deployment as an alternative to Netlify:

```yaml
services:
  - type: web
    name: tourpulse-api
    env: node
    buildCommand: npm install && npm --workspace @tourpulse/shared run build && npm --workspace @tourpulse/api run build
    startCommand: node apps/api/dist/server.js
```

> **Note**: The free tier on Render spins down after 15 minutes of inactivity. Cold starts (up to 60 seconds) will break PWA offline cache expectations. Upgrade to a paid tier for production use.

---

## 10. Environment Variable Reference

Full list of supported variables (copy from `.env.example`):

```env
NODE_ENV=development
PORT=4000
APP_URL=http://localhost:4000
MONGODB_URI=mongodb://127.0.0.1:27017/tourpulse

JWT_ACCESS_SECRET=                        # openssl rand -base64 48
JWT_ACCESS_TTL_SEC=900
REFRESH_TTL_DAYS=30

CODES_ENCRYPTION_KEY=                     # openssl rand -base64 32

GOOGLE_MAPS_SERVER_KEY=
GOOGLE_MAPS_BROWSER_KEY=
GOOGLE_MAPS_MAP_ID=
ROUTES_TRAFFIC_AWARE=false
MATRIX_MAX_ELEMENTS_PER_REQUEST=100

MAX_STOPS_PER_TOUR=10
OPTIMIZE_DAILY_LIMIT=50

ANTHROPIC_API_KEY=
AI_MODEL=claude-haiku-5-5
AI_MAX_TOKENS_DEFAULT=1024
AI_DAILY_LIMIT_PER_AGENT=100

EMAIL_PROVIDER=console
EMAIL_FROM=TourPulse <no-reply@yourdomain.com>
RESEND_API_KEY=
SMTP_URL=

LOG_LEVEL=info
```

---

*Setup guide prepared as part of Milestone 2 — Baseline Audit, Requirements Assessment & AI Validation.*
