# TourPulse AI — Requirements Register
**Milestone 2 Deliverable**
Last updated: 2026-12-30

Legend: ✅ Complete | ⚠️ Partial | ❌ Not Started | 🔒 Needs Owner Decision

---

## A-Level Requirements (A01–A14)

| Ref | Requirement | Status | Notes | Milestone |
|-----|-------------|--------|-------|-----------|
| A01 | User registration and login with secure session management | ✅ Complete | Argon2 hashing, JWT + httpOnly refresh cookie, token rotation with reuse detection | M1 ✅ |
| A02 | Password reset via email link | ✅ Complete | Tokenised link, 1-hour expiry, session revocation on reset | M1 ✅ |
| A03 | Property CRUD with encrypted lockbox/gate codes | ✅ Complete | AES-256-GCM encryption at rest; codes never logged or sent to AI | M1 ✅ |
| A04 | Tour creation with multiple property stops | ✅ Complete | Up to 10 stops (configurable), draft → scheduled lifecycle | M1 ✅ |
| A05 | Route optimisation (shortest visiting order) | ✅ Complete | Exact DP optimizer verified against brute-force reference; traffic-aware option | M1 ✅ |
| A06 | Travel-time and distance calculations via Google Maps Routes API | ⚠️ Partial | Code implemented to spec; untested against live API credentials | M3 |
| A07 | Property address autocomplete via Google Places API (New) | ⚠️ Partial | Code implemented; untested against live API credentials | M3 |
| A08 | Daily agenda view (today's tours, timezone-aware) | ✅ Complete | Filters by agent, date, timezone; decrypts codes for agenda display | M1 ✅ |
| A09 | Showing request via SMS / email (one-tap deep links) | ✅ Complete | sms: and mailto: deep links; Twilio server-side SMS pending M6 | M6 |
| A10 | Calendar integration (Google Calendar / Outlook) | ❌ Not Started | Affects availability and tour event creation | M4 |
| A11 | Public booking link (/book/:slug) | ❌ Not Started | Buyer self-schedule; conflict prevention | M5 |
| A12 | SMS confirmation automation (Twilio) | ❌ Not Started | Send/receive 2-hour prior confirmations | M6 |
| A13 | Subscription billing (Stripe) | ❌ Not Started | Basic $39 / Pro $49 / Premium $69 + 14-day trial | M7 |
| A14 | Mileage log with CSV export and tax deduction | ✅ Complete | Override miles, rate-based deduction, full CSV export | M1 ✅ |

---

## B-Level Requirements

| Ref | Requirement | Status | Notes | Milestone |
|-----|-------------|--------|-------|-----------|
| B01 | Client management (name, phone, email, notes) | ✅ Complete | CRUD with tour associations, archival | M1 ✅ |
| B02 | Time-saved and distance stats (weekly/monthly/yearly) | ✅ Complete | Aggregation pipeline with period comparison | M1 ✅ |
| B03 | Agent preferences (timezone, working hours, start location, nav app) | ✅ Complete | Affects scheduling, agenda, deep links | M1 ✅ |
| B04 | PWA installability (mobile + desktop) | ⚠️ Partial | Service worker, offline cache, manifest complete; app icons missing | M14 |
| B05 | Offline support for agenda and tour detail | ✅ Complete | NetworkFirst strategy with 7-day cache for /api/agenda and /api/tours/* | M1 ✅ |
| B06 | Trial engagement emails (days 3, 7, 12) | ❌ Not Started | Requires Resend/SMTP configured + Stripe trial state | M8 |
| B07 | Lead intake endpoint (Zillow, KVCore, LionDesk) | ❌ Not Started | Webhook / Zapier compatible | M8 |
| B08 | Branding on public booking page (plan-dependent) | ❌ Not Started | Depends on M5 public booking + M7 billing tiers | M5/M7 |
| B09 | Property deduplication (by placeId) | ✅ Complete | Unique index on agentId + placeId | M1 ✅ |
| B10 | Secure property access on location detection (150m radius) | ❌ Not Started | Geolocation API + configurable radius | M9 |

---

## C-Level Requirements (C01–C10)

| Ref | Requirement | Status | Notes | Milestone |
|-----|-------------|--------|-------|-----------|
| C01 | Team invitations and role-based access (owner/manager/agent) | ❌ Not Started | Team calendar visibility, lead allocation | M10 |
| C02 | Team brokerage billing (seat-based) | ❌ Not Started | 🔒 Owner must approve seat billing rules | M10 |
| C03 | Affiliate referral tracking and commission calculation | ❌ Not Started | 🔒 Owner must approve commission rates/policy | M11 |
| C04 | Two-factor authentication | ❌ Not Started | 🔒 Owner must confirm required method | M11 |
| C05 | Automated Stripe billing for Elite Luxury Kit promotion | ❌ Not Started | 50% off M1–M3 for Pro/Premium kit buyers; excludes Basic | M7 |
| C06 | Three-day refund workflow | ❌ Not Started | 🔒 Owner must approve eligibility rules | M7 |
| C07 | MLS readiness (architecture for future integration) | ⚠️ Partial | Property model structured for MLS#; actual MLS access needs agreements | M14 |
| C08 | International expansion readiness (currencies, timezones, localisation) | ⚠️ Partial | Timezone-aware throughout; multi-currency not yet configured | M14 |
| C09 | Configurable quiet hours and consent for SMS | ❌ Not Started | Required for Twilio TCPA compliance | M6 |
| C10 | SMS STOP/START/HELP compliance | ❌ Not Started | Required for A2P 10DLC | M6 |

---

## Q-Level Requirements (Q01–Q14)

| Ref | Requirement | Status | Notes | Milestone |
|-----|-------------|--------|-------|-----------|
| Q01 | Input validation on all API endpoints | ✅ Complete | Zod schemas on all routes; 400 errors with field-level messages | M1 ✅ |
| Q02 | Rate limiting | ✅ Complete | Global rate limiter + per-route limits on auth endpoints | M1 ✅ |
| Q03 | HTTPS and secure headers | ✅ Complete | Helmet CSP, X-Powered-By removed, HSTS via platform | M1 ✅ |
| Q04 | Access code protection (never logged, never sent to AI) | ✅ Complete | Encryption enforced at service layer; codes excluded from AI context | M1 ✅ |
| Q05 | Refresh token rotation with reuse detection | ✅ Complete | rotatedAt flag; reuse triggers full session revocation | M1 ✅ |
| Q06 | Per-agent data isolation | ✅ Complete | All queries filter by agentId; cross-agent access returns 404 | M1 ✅ |
| Q07 | Backend integration test suite (50+ tests) | ✅ Complete | 81 tests across 17 files (16 shared, 55 api, 10 web); all passing as of M2 | M1 ✅ |
| Q08 | Frontend component tests | ⚠️ Partial | 10 tests (CodeReveal, TimeWindowInput, dates); 3 open (AddressAutocomplete, StopTimeline, ShowingRequestSheet) | M14 |
| Q09 | End-to-end Playwright smoke test | ❌ Not Started | Needs live staging with real Google credentials | M14 |
| Q10 | Lighthouse PWA audit (90+ score) | ❌ Not Started | Blocked by missing app icons; needs deployed build | M14 |
| Q11 | Manual iOS/Android testing (install, offline, deep links) | ❌ Not Started | Needs real devices and live staging | M14 |
| Q12 | Per-agent AI usage tracking and configurable limits | ✅ Complete | MongoDB AiUsage model with 90-day TTL; per-agent/feature index; daily limit enforced in ai.service.ts | M2 ✅ |
| Q13 | Monitoring and error tracking (Sentry or equivalent) | ❌ Not Started | Structured logging exists; external Sentry not configured | M14 |
| Q14 | Backup configuration and restoration documentation | ❌ Not Started | MongoDB Atlas backup policy; restore runbook | M14 |

---

## AI Requirements (AI01–AI07)

| Ref | Requirement | Status | Notes | Milestone |
|-----|-------------|--------|-------|-----------|
| AI01 | Shared AI infrastructure (server-side, structured responses, usage tracking, provider fallback, data minimisation) | ✅ Complete | Anthropic SDK; tool_use + zodToJsonSchema for schema enforcement; AiUsage MongoDB model; daily limit; validate + usage endpoints live | M2 ✅ |
| AI02 | Daily AI briefing (summarise schedule, unconfirmed appointments, travel conflicts) | ❌ Not Started | Depends on AI01 | M12 |
| AI03 | Buyer-property matching (rank agent's own properties against buyer preferences) | ❌ Not Started | Depends on AI01 | M12 |
| AI04 | Post-tour intelligence (feedback capture, pattern identification, next steps) | ❌ Not Started | Depends on AI01 | M13 |
| AI05 | Personalised follow-up drafts (email/SMS, requires agent approval) | ❌ Not Started | Depends on AI01; respects opt-out/consent | M13 |
| AI06 | Ask TourPulse AI (conversational assistant, read-only by default) | ❌ Not Started | Depends on AI01; write actions need explicit confirmation | M13 |
| AI07 | Proactive recommendations (overdue follow-ups, schedule gaps, disrupted tours) | ❌ Not Started | Depends on AI01 | M13 |

---

## Owner Decisions Required

| Decision | Needed By | Status |
|----------|-----------|--------|
| Confirm AI model provider (Anthropic / OpenAI / Gemini) | M2 | ✅ Resolved — Anthropic `claude-haiku-5-5` confirmed by owner |
| Stripe team seat-billing rules | M7/M10 | 🔒 Pending |
| Three-day refund eligibility and approval rules | M7 | 🔒 Pending |
| Affiliate commission percentage, attribution period, payout policy | M11 | 🔒 Pending |
| Twilio US A2P 10DLC registration and business approval | M6 | 🔒 Pending |
| Zillow / KVCore / LionDesk access or authorisations | M8 | 🔒 Pending |
| Beta participant incentives and recruitment budget | Beta | 🔒 Pending |
| Annual plan pricing | M7+ | 🔒 Pending |
| 2FA method (TOTP / SMS / email) | M11 | 🔒 Pending |

---

## Defects Identified in Audit

| ID | Description | Severity | Milestone to Fix |
|----|-------------|----------|-----------------|
| D01 | App icons (192px, 512px, maskable, apple-touch) missing — Lighthouse PWA will fail | Medium | M14 |
| D02 | Google Maps credentials never validated against live API — property creation and routing untested end-to-end | High | M3 |
| D03 | 3 frontend component tests open (AddressAutocomplete, StopTimeline, ShowingRequestSheet) | Low | M14 |
| D04 | render.yaml uses free tier (sleeps when idle) — breaks PWA offline cache on cold start | Medium | M14 |
| D05 | No Playwright e2e smoke test written | Low | M14 |

---

## Test Results (Milestone 2 Baseline)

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
| **Total tests** | **81** |
| Passing | **81** |
| Failing | **0** |
| Test runner | Vitest 3.2.7 |
