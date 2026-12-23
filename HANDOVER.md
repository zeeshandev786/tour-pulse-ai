# TourPulse AI — Handover

Order 1 ("Tours & Routes") implementation. See `.specs/` for the full specification this was built against.

## Running locally

Requires Node.js 24 LTS and a MongoDB instance (local or Atlas).

```bash
npm install
cp .env.example .env   # fill in MongoDB URI, JWT secret, codes encryption key, Google Maps keys
npm run dev:api         # API on :4000
npm run dev:web         # Vite dev server on :5173, proxies /api to :4000
```

Open http://localhost:5173.

To seed a demo account with sample properties, clients and tours (blocked in production):

```bash
npm run seed:staging -w apps/api
```

Creates `demo@tourpulse.test` / `TourPulseDemo123!` with 8 properties, 3 clients, 2 upcoming tours and 6 completed tours (so Stats and Mileage aren't empty). Safe to re-run — it resets the account each time.

## Environment variables

See `.env.example` for the full list with descriptions; `apps/api/src/config/env.ts` validates all of them at startup and refuses to boot if any required one is missing. The two most important to get right:

- `CODES_ENCRYPTION_KEY` — 32 random bytes, base64-encoded (`openssl rand -base64 32`). Encrypts lockbox/gate codes at rest. **Losing this key means losing every stored code** — keep it in a password manager.
- `GOOGLE_MAPS_SERVER_KEY` / `GOOGLE_MAPS_BROWSER_KEY` / `GOOGLE_MAPS_MAP_ID` — see "Google Cloud setup" below.

## Google Cloud setup

Per `.specs/07_google_maps_integration.md` and `.specs/10_deployment_and_env.md` §5:

1. Enable **Maps JavaScript API**, **Places API (New)**, and **Routes API** on the project (not the legacy Distance Matrix/Directions/Geocoding APIs).
2. Create two keys: a browser key restricted by HTTP referrer to your domain(s) and scoped to Maps JavaScript API only; a server key with no IP restriction (PaaS IPs aren't static), scoped to Places API (New) + Routes API. The server key is never sent to the browser.
3. Create a Map ID (JavaScript, vector) for Advanced Markers.
4. Set a budget alert.

**Not yet done in this handover:** the actual Google Cloud project, billing account, and live API keys weren't available in the environment this was built in. The `places:autocomplete` and `computeRouteMatrix` requests are implemented exactly to the documented request/response contracts, but day 1 of the original plan calls for a manual curl-based sanity check against live credentials — do that before relying on autocomplete/optimize in a real environment.

## Deploying

`Dockerfile` builds `packages/shared` → `apps/web` → `apps/api` and runs a single Node process that serves both `/api/*` and the built SPA (one deployment, no CORS — see D13 in `01_scope_and_decisions.md`). Needs a host that keeps a container running continuously (not a "sleeps when idle" free tier — that breaks the PWA's offline cache and gives a bad first impression on a cold start).

```bash
docker build -t tourpulse .
docker run -p 4000:4000 --env-file .env tourpulse
```

Health check: `GET /api/health`.

## What's implemented

Everything in `.specs/01_scope_and_decisions.md` §1 (Order 1's full scope): auth with refresh-token rotation and reuse detection, onboarding + demo tour, properties with encrypted codes, the exact-DP route optimizer (verified against `.specs/reference/optimizer_reference.py` — see below), tour scheduling and status lifecycle, the daily agenda, one-tap navigation deep links, showing requests via `sms:`/`mailto:`, time-saved stats, and the mileage log with CSV export. Full backend test suite: 50 integration tests (`apps/api`) + 16 unit tests (`packages/shared`, including a 300-instance property test comparing the optimizer against brute force). Frontend: all pages from `08_frontend_pwa.md`, PWA manifest + service worker with the specified offline caching rules, install prompts, code-split routes.

## What's not done / needs attention before this ships

- **App icons** (`apps/web/public/icons/*.png`) don't exist — the manifest and `index.html` reference them, but no actual PNG assets were generated (that's a design deliverable, not something to fake). Lighthouse PWA-installability will fail until real icons (192/512/maskable/apple-touch) are added.
- **No real Google Maps credentials** were available while building this — see "Google Cloud setup" above.
- **Playwright e2e smoke test** (`.specs/09_testing_and_acceptance.md` §1) wasn't written — it needs a deployed staging environment with real Google keys to be meaningful, which didn't exist yet.
- **Manual iOS/Android testing** (install, deep links, offline, code copy) — needs real devices and, again, a live staging deployment.
- **Lighthouse audit** — same, needs a real deployed build to measure.
- A handful of frontend component tests are still open (`AddressAutocomplete`, `StopTimeline`, `ShowingRequestSheet` per `09_testing_and_acceptance.md` §1); `CodeReveal` and `TimeWindowInput` are covered.

## Repository layout

```
packages/shared/   zod schemas, enums, unit conversions, the routing engine, demo-tour data,
                    navigation deep links, showing-request text templates
apps/api/           Express 5 API, MongoDB/Mongoose models, one module per feature
apps/web/           React 19 + Vite PWA
```

See `.specs/02_architecture.md` for the module layout convention (`*.model.ts`, `*.service.ts`, `*.controller.ts`, `*.routes.ts`, `*.mapper.ts` per feature).
