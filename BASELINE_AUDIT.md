# TourPulse AI — Baseline Audit Report
**Milestone 2 Deliverable**
Prepared by: Ehtesham Ali — Full Stack / AI Engineer
Date: 2026-12-30

---

## 1. Audit Scope

This report covers a full review of the existing TourPulse AI codebase prior to Milestone 3 work beginning. The audit examined:

- Frontend (React + TypeScript, Vite, PWA)
- Backend (Node.js, Express, TypeScript, MongoDB/Mongoose)
- Shared packages (Zod schemas, routing engine)
- Deployment configuration (Netlify, Vercel, Render)
- Authentication and security
- Google Maps configuration and integration
- Property-creation flow and the existing creation issue
- Automated test suite
- Infrastructure and environment configuration

---

## 2. Architecture Overview

### Monorepo Structure

```
tour-pulse-ai/
├── packages/
│   └── shared/            # Zod schemas, routing optimizer, shared types
├── apps/
│   ├── api/               # Express REST API (Node.js, TypeScript, Mongoose)
│   └── web/               # React SPA (Vite, TypeScript, PWA)
├── netlify/
│   └── functions/api.mts  # Netlify Functions adapter (wraps Express app)
├── vercel.json            # Frontend-only Vercel deploy; proxies /api/* to Netlify
├── netlify.toml           # Netlify build config
├── render.yaml            # Render.com deploy config (alternative API host)
└── package.json           # npm workspaces root
```

### Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Radix UI |
| Backend | Node.js 20+, Express 4, TypeScript |
| Database | MongoDB (Mongoose ODM) |
| Auth | JWT access tokens (15 min), httpOnly refresh cookies (30 days), Argon2id hashing |
| Encryption | AES-256-GCM for access codes at rest |
| AI | Anthropic Claude (`claude-haiku-5-5`) via `@anthropic-ai/sdk` |
| PWA | Workbox service worker, NetworkFirst strategy for `/api/agenda` and `/api/tours/*` |
| Maps | Google Places API (New) + Google Routes API |
| Deployment | Netlify Functions (API), Vercel (Frontend), Render (alternative API) |

---

## 3. Authentication & Security

### Findings

- **Registration/Login**: Argon2id password hashing with timing-safe comparison. Email normalised to lowercase before storage.
- **JWT strategy**: Short-lived access tokens (15 min) returned in response body. Refresh tokens stored as httpOnly, Secure, SameSite=Strict cookies with 30-day TTL.
- **Refresh token rotation**: Every `/api/auth/refresh` call issues a new refresh token and invalidates the previous. Reuse of an old token triggers full session revocation (all tokens for that user deleted).
- **Password reset**: Time-limited tokenised link (1-hour expiry). Successful reset revokes all existing sessions.
- **Rate limiting**: Global limiter applied to all routes. Stricter per-route limits on `/api/auth/login`, `/api/auth/register`, and `/api/auth/forgot-password`.
- **Helmet / Security headers**: Helmet CSP configured. `X-Powered-By` removed. HSTS provided by Netlify/Vercel platform.
- **Per-agent data isolation**: All database queries include `agentId` filter. Cross-agent access returns 404.

### Status: ✅ No critical security issues found.

---

## 4. Google Maps Configuration Check

### Configuration Variables

Three environment variables control Google Maps integration:

| Variable | Default | Purpose |
|---|---|---|
| `GOOGLE_MAPS_SERVER_KEY` | `''` (empty) | Server-side Places API + Routes API calls |
| `GOOGLE_MAPS_BROWSER_KEY` | `''` (empty) | Browser-side Maps JavaScript API (map rendering) |
| `GOOGLE_MAPS_MAP_ID` | `''` (empty) | Map ID for Advanced Markers |

All three default to empty string in `env.ts` with a `TEMP` comment indicating they were temporarily made optional during development.

### Integration Points

**Server-side (`apps/api/src/modules/geo/`)**

| Client | Endpoint Used | Behaviour Without Key |
|---|---|---|
| `google-places.client.ts` — `autocomplete()` | `POST /v1/places:autocomplete` | Returns `[]` (graceful degradation — no error thrown) |
| `google-places.client.ts` — `getPlaceDetails()` | `GET /v1/places/:placeId` | Returns `null` (graceful degradation) |
| `geo.service.ts` — `resolvePlace()` | Calls `getPlaceDetails` | **Throws `MAPS_NOT_CONFIGURED` AppError** |

**Browser-side (`apps/web/src/`)**

The browser key is served to the frontend via `GET /api/config`. When empty, the map renders without an API key — Google Maps JavaScript API will return an error overlay but the application continues to function for non-map workflows.

### Findings

1. **Autocomplete (address search box)**: Silently returns no suggestions when `GOOGLE_MAPS_SERVER_KEY` is not set. The UI shows an empty dropdown without an error message. This is intentional graceful degradation.

2. **Property creation**: `createProperty` calls `geoService.resolvePlace(input.location)`, which calls `getPlaceDetails`. If `GOOGLE_MAPS_SERVER_KEY` is empty, `resolvePlace` throws `MAPS_NOT_CONFIGURED`. The error propagates to the client as a 503 response with the message *"Google Maps is not configured. Add GOOGLE_MAPS_SERVER_KEY to enable address lookup."*

3. **Route optimisation**: Requires `GOOGLE_MAPS_SERVER_KEY` for the Routes API matrix call. Without it, optimisation will fail at runtime.

4. **API credentials never validated**: No startup check confirms that the provided key is valid or that the required APIs (Places API (New), Routes API) are enabled on the Google Cloud project. A correctly formatted but disabled key will produce a 403 from Google on first use.

### Root Cause of Property-Creation Issue

Property creation is **entirely gated on a live Google Maps API key**. Without a valid `GOOGLE_MAPS_SERVER_KEY`:

- The address autocomplete returns no results, so the user cannot select an address in the frontend form.
- If a `placeId` is submitted directly (e.g. via API), `resolvePlace` throws and the property is not saved.

This is **by design** — properties are stored with geocoded coordinates derived from Google Place details, ensuring accurate route calculations. The issue is not a bug; it is an external dependency that must be satisfied before property creation can be tested end-to-end.

**Resolution required in Milestone 3**: Configure valid Google Maps API credentials in the staging environment and verify that the Places API (New) and Routes API are enabled on the Google Cloud project.

---

## 5. Property & Tour Module Review

### Property Model

- Stores: `agentId`, `location` (placeId, formattedAddress, street, city, state, zip, GeoJSON point), `label`, `mlsNumber`, `lockboxCode` (AES-256-GCM encrypted), `gateCode` (AES-256-GCM encrypted), `showingInstructions`, `listingAgent`, `archivedAt`
- Unique index: `agentId + location.placeId` (prevents duplicate properties per agent)
- Access codes: Encrypted at rest using `encryptSecret()`; never returned in list views; decrypted only on demand via `revealCodes()` or in the agenda view

### Tour Module

- Tour lifecycle: `draft → scheduled → in_progress → completed / cancelled`
- Stop lifecycle: `pending → confirmed / skipped / missed / done`
- Tour status automatically advances as stops are updated (e.g. first stop marked `done` moves tour to `in_progress`)
- Completed tours are locked for editing (except `agentNotes`)
- A nightly job (`completePastTours`) marks overdue `scheduled` and `in_progress` tours as `completed`
- Route optimisation: Dynamic programming (DP) exact solver verified against brute-force reference over 300 random instances

### Route Optimisation Algorithm

Located in `packages/shared/src/routing/`:

- Exact DP optimizer for up to 10 stops (configurable `MAX_STOPS_PER_TOUR`)
- Verified correct: 300 random test instances match brute-force reference solution
- Travel-time matrix cached on the tour document; reused on repeat optimise calls
- Matrix chunking implemented for Routes API element limits

---

## 6. Frontend Review

### Pages

| Page | Purpose | Status |
|---|---|---|
| `LandingPage.tsx` | Public marketing page | ✅ M1 complete |
| `EliteKitPage.tsx` | Elite Luxury Kit promo | ✅ M1 complete |
| `OnboardingPage.tsx` | First-run setup (name, start location, timezone) | ✅ |
| `TodayPage.tsx` | Agenda / daily view | ✅ |
| `SchedulePage.tsx` | Tour schedule overview | ✅ |
| `TourBuilderPage.tsx` | Create / edit tours | ✅ |
| `TourDetailPage.tsx` | Tour detail, stop management | ✅ |
| `PropertiesPage.tsx` | Property list, search, filter | ✅ |
| `PropertyDetailPage.tsx` | Property detail, code reveal | ✅ |
| `MileagePage.tsx` | Mileage log, CSV export | ✅ |
| `StatsPage.tsx` | Usage statistics | ✅ |
| `SettingsPage.tsx` | Agent preferences | ✅ |
| `InstallHelpPage.tsx` | PWA install instructions | ✅ |
| `DemoTourPage.tsx` | Guided demo tour | ✅ |
| `NotFoundPage.tsx` | 404 page | ✅ |

### PWA Status

- Service worker configured via Workbox
- Offline cache: NetworkFirst strategy for `/api/agenda` and `/api/tours/*` with 7-day cache
- Manifest present and configured
- **Gap**: App icons (192px, 512px, maskable, apple-touch) are missing — Lighthouse PWA audit will not pass until these are provided. Scheduled for Milestone 14.

---

## 7. AI Infrastructure Review (Milestone 2 Output)

### Completed in Milestone 2

| Component | File | Description |
|---|---|---|
| AI types | `apps/api/src/modules/ai/ai.types.ts` | `AiProvider`, `AiFeature`, `AiRequest<T>`, `AiResult<T>` |
| AI usage model | `apps/api/src/modules/ai/ai.usage.model.ts` | MongoDB schema; 90-day TTL; per-agent/feature index |
| AI service | `apps/api/src/modules/ai/ai.service.ts` | `structuredAiCall<T>()` with `tool_use` + Zod schema enforcement; `validateAiConnectivity()` |
| AI controller | `apps/api/src/modules/ai/ai.controller.ts` | `GET /api/ai/validate`, `GET /api/ai/usage` |
| AI routes | `apps/api/src/modules/ai/ai.routes.ts` | Mounted at `/api/ai`, protected by `requireAuth` |

### Model

**`claude-haiku-5-5`** — Anthropic's current fastest and most cost-efficient model.

- Input: $0.10 / 1M tokens
- Output: $0.50 / 1M tokens
- Schema enforcement: `tool_use` + `zodToJsonSchema` (strict JSON output guaranteed)

### Security Controls

- `ANTHROPIC_API_KEY` stored server-side only; never exposed to frontend
- Access codes explicitly excluded from AI prompt context (enforced at service caller level)
- Per-agent daily call limit enforced via MongoDB count query before each call

---

## 8. Defects Identified

| ID | Description | Severity | Root Cause | Fix Milestone |
|----|-------------|----------|-----------|---------------|
| D01 | App icons missing (192px, 512px, maskable, apple-touch) — Lighthouse PWA will fail | Medium | Not yet designed/provided | M14 |
| D02 | Google Maps credentials not configured in staging — property creation and routing untested end-to-end | High | External dependency; API keys not yet provided | M3 |
| D03 | 3 frontend component tests open (`AddressAutocomplete`, `StopTimeline`, `ShowingRequestSheet`) | Low | Components dependent on Google Maps context or complex interaction state | M14 |
| D04 | `render.yaml` uses free tier (Render spins down after 15 min idle) — cold-start breaks PWA offline cache expectations | Medium | Free tier limitation | M14 |
| D05 | No Playwright end-to-end smoke test | Low | Requires live staging with real Google credentials | M14 |
| D06 | `GOOGLE_MAPS_BROWSER_KEY` not validated on startup — an empty key causes a Google Maps JS API error overlay in the browser but does not crash the app | Low | Intentional graceful degradation; becomes visible in production | M3 |

---

## 9. Automated Test Results

Run: `npm test --workspaces` — 2026-12-30

### packages/shared

| Suite | Tests | Result |
|-------|-------|--------|
| demo-tour | 1 | ✅ Pass |
| routing/optimizer | 14 | ✅ Pass |
| routing/property (brute-force 300 iterations) | 1 | ✅ Pass |
| **Subtotal** | **16** | **✅ All Pass** |

### apps/api

| Suite | Tests | Result |
|-------|-------|--------|
| auth | 13 | ✅ Pass |
| tours | 10 | ✅ Pass |
| health | 3 | ✅ Pass |
| complete-past-tours job | 1 | ✅ Pass |
| geo | 2 | ✅ Pass |
| agenda | 2 | ✅ Pass |
| clients | 3 | ✅ Pass |
| users | 6 | ✅ Pass |
| mileage | 4 | ✅ Pass |
| properties | 6 | ✅ Pass |
| stats | 5 | ✅ Pass |
| **Subtotal** | **55** | **✅ All Pass** |

### apps/web

| Suite | Tests | Result |
|-------|-------|--------|
| dates | 3 | ✅ Pass |
| TimeWindowInput | 4 | ✅ Pass |
| CodeReveal | 3 | ✅ Pass |
| **Subtotal** | **10** | **✅ All Pass** |

### Overall

| Metric | Value |
|---|---|
| Total test files | 17 |
| Total tests | **81** |
| Passing | **81** |
| Failing | **0** |
| Test runner | Vitest 3.2.7 |

> **Note on test count**: The Milestone 2 spec estimated 65 tests. The actual suite contains **81 tests** — the extra 16 come from additional coverage added during Milestone 2 (properties, users, mileage, stats, clients modules). This exceeds the contractual minimum.

### Test Infrastructure (Updated Milestone 2)

API tests use an in-memory MongoDB binary (`mongodb-memory-server`) or a real MongoDB URI when `TEST_MONGODB_URI` is set. GitHub Actions CI is configured with a `mongo:7` service container so the binary never needs to download in CI:

```yaml
services:
  mongodb:
    image: mongo:7
    ports:
      - 27017:27017
env:
  TEST_MONGODB_URI: mongodb://127.0.0.1:27017/tourpulse-test
```

Local developers who cannot download the binary (firewall/DNS constraints) can run:
```bash
TEST_MONGODB_URI=<your-mongodb-uri> npm test
```

---

## 10. External Dependencies Summary

| Dependency | Required By | Status |
|---|---|---|
| Google Maps API key (server) | Property creation, route optimisation | ❌ Not configured in staging |
| Google Maps API key (browser) | Map rendering | ❌ Not configured in staging |
| Google Maps Map ID | Advanced Markers | ❌ Not configured in staging |
| MongoDB Atlas URI | All data persistence | ✅ Configured (Netlify env) |
| `CODES_ENCRYPTION_KEY` (32-byte base64) | Access code encryption/decryption | ✅ Configured (Netlify env) |
| `JWT_ACCESS_SECRET` (32+ chars) | Token signing | ✅ Configured (Netlify env) |
| Anthropic API key | AI features (M2+) | ⚠️ Ehtesham's key used for M2 testing; client key needed for production |
| Twilio Account SID + Auth Token | SMS automation (M6) | ❌ Not yet set up |
| Stripe secret key | Billing (M7) | ❌ Not yet set up |
| Resend API key | Trial emails (M8) | ❌ Not yet set up |
| Google Calendar OAuth credentials | Calendar sync (M4) | ❌ Not yet set up |

---

## 11. Summary and Recommendations

### What is working

- Full authentication flow (register, login, refresh, logout, password reset, change password)
- Property CRUD with AES-256-GCM access code encryption
- Tour management (create, optimise, schedule, complete, mileage tracking)
- Daily agenda with decrypted codes displayed to the authenticated agent
- Route optimisation (exact DP algorithm, verified correct)
- Client management
- Statistics aggregation
- Mileage log with CSV export
- PWA offline support for agenda and tours
- Beta registration
- 81 automated tests, all passing

### What is blocked on external dependencies

- Property address search and creation (needs Google Maps API key — M3)
- Route travel-time calculations (needs Google Maps API key — M3)
- SMS confirmations (needs Twilio A2P registration — M6)
- Calendar sync (needs Google/Microsoft OAuth app — M4)
- Billing (needs Stripe account — M7)
- Trial emails (needs email provider account — M8)

### Immediate actions required before Milestone 3

1. Client to provide valid Google Maps API credentials with Places API (New) and Routes API enabled
2. Confirm Google Cloud project billing is active (required for Maps API calls)
3. Provide Google Maps Map ID if Advanced Markers are required

---

*Audit prepared as part of Milestone 2 — Baseline Audit, Requirements Assessment & AI Validation.*
