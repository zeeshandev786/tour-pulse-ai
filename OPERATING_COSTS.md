# TourPulse AI — Operating Cost Assessment
**Milestone 2 Deliverable**
Prepared by: Ehtesham Ali — Full Stack / AI Engineer
Date: 2026-12-30

All figures are estimates based on current published pricing and reasonable usage assumptions for a small-to-medium SaaS with 1–50 active agents. Actual costs will vary with real-world usage. Prices are in USD.

---

## Summary Table

| Category | Provider | One-time | Monthly (low) | Monthly (mid) | Monthly (high) |
|---|---|---|---|---|---|
| Frontend hosting | Vercel | $0 | $0 | $0 | $0–$20 |
| API / Backend hosting | Netlify | $0 | $0 | $19 | $19–$99 |
| Database | MongoDB Atlas | $0 | $0 | $9–$25 | $57+ |
| Google Maps | Google Cloud | $0 | $0–$5 | $20–$80 | $80–$300 |
| Email delivery | Resend | $0 | $0 | $0–$20 | $20+ |
| Monitoring / Error tracking | Sentry | $0 | $0 | $0–$26 | $26+ |
| AI — Anthropic | Anthropic | $0 | ~$0.14/agent | ~$1–5 | ~$10–50 |
| SMS — Twilio A2P 10DLC | Twilio | $19 | $11 | $14–$20 | $20–$100 |
| **Estimated total** | | **$19** | **~$11** | **~$63–$149** | **$226+** |

---

## 1. Frontend Hosting — Vercel

**Current setup**: Static SPA deployed to Vercel. The `vercel.json` proxies `/api/*` to the Netlify-hosted API.

| Plan | Cost | Included |
|---|---|---|
| Hobby (free) | $0/mo | 100 GB bandwidth, unlimited deployments |
| Pro | $20/mo | 1 TB bandwidth, preview deployments, analytics |

**Recommendation**: Free (Hobby) plan sufficient until traffic grows above 100 GB/month. Upgrade to Pro ($20/mo) for team access and production analytics.

**Estimated monthly cost: $0 (free tier)**

---

## 2. API / Backend Hosting — Netlify Functions

**Current setup**: Express API wrapped as a Netlify Function (`netlify/functions/api.mts`).

| Plan | Cost | Function invocations | Bandwidth |
|---|---|---|---|
| Starter (free) | $0/mo | 125,000/mo | 100 GB/mo |
| Pro | $19/mo | 2M/mo | 400 GB/mo |

**Usage estimate**: Each API call = 1 function invocation. At 100 active agents making 50 API calls/day: 100 × 50 × 30 = 150,000 invocations/month → exceeds free tier at scale.

| Agent count | Est. invocations/mo | Recommended plan |
|---|---|---|
| 1–10 | ~15,000–75,000 | Free (Starter) |
| 10–50 | ~75,000–375,000 | Pro ($19/mo) |
| 50+ | 375,000+ | Pro or Enterprise |

**Render alternative**: `render.yaml` is included for Render.com deployment.
- Free tier: spins down after 15 min idle (not suitable for production PWA)
- Starter paid: ~$7/mo (always-on, 512 MB RAM)
- Standard: ~$25/mo (1 GB RAM, recommended)

**Estimated monthly cost: $0 (free tier, early stage) → $19/mo (Netlify Pro at scale)**

---

## 3. Database — MongoDB Atlas

**Current setup**: MongoDB Atlas (cloud-hosted). Connection URI stored in `MONGODB_URI` env var.

| Tier | Cost | Storage | RAM |
|---|---|---|---|
| M0 Shared (free) | $0/mo | 512 MB | Shared |
| M2 Shared | $9/mo | 2 GB | Shared |
| M10 Dedicated | $57/mo | 10 GB | 2 GB |
| M20 Dedicated | $133/mo | 20 GB | 4 GB |

**Storage estimate**: Each agent's data (properties, tours, clients, mileage, agenda) = approximately 1–5 MB/month of new data. 50 agents × 5 MB/mo = 250 MB/mo growth.

| Agent count | Recommended tier |
|---|---|
| 1–10 (early beta) | M0 free — 512 MB total |
| 10–50 | M2 ($9/mo) or M10 ($57/mo) if performance matters |
| 50+ | M10 ($57/mo) dedicated |

**AI usage records**: AiUsage documents auto-expire after 90 days (TTL index), keeping storage bounded.

**Estimated monthly cost: $0 (M0 free, early stage) → $9–$57/mo at scale**

---

## 4. Google Maps API

**Current setup**: Google Places API (New) + Google Routes API. Keys stored in `GOOGLE_MAPS_SERVER_KEY`, `GOOGLE_MAPS_BROWSER_KEY`, `GOOGLE_MAPS_MAP_ID`.

**Note**: Google Maps Platform requires a billing account to be active, even for free-tier usage. New accounts receive $200/mo in free credits.

### Places API (New) — Server-side

| Call type | Rate (after free $200 credit) |
|---|---|
| Autocomplete (per session) | $0.017/session |
| Place Details | $0.017/request |

### Routes API — Server-side

| Call type | Rate |
|---|---|
| Route Matrix element | $0.01/element (up to 10 elements/request free) |
| Compute Routes | $0.01/request |

### Maps JavaScript API — Browser-side

| Call type | Rate |
|---|---|
| Dynamic maps (map loads) | $7/1,000 loads (after 28,000 free/mo) |

### Usage estimate (50 active agents, 5 tours/week each)

| Call type | Volume/mo | Cost/mo |
|---|---|---|
| Autocomplete sessions | 50 agents × 20 properties × 1 session | ~$17 |
| Place Details | Same as above | ~$17 |
| Route Matrix | 50 agents × 20 tours × 10 elements | ~$100 — but covered by $200 free credit |
| Map loads | 50 agents × 30 opens/mo | ~1,500 loads — within 28,000 free limit |
| **Estimated total (after $200 credit)** | | **~$0–$34** |

**At low volume (1–10 agents, early beta)**: Well within the $200/month free credit. Effectively $0.

**At scale (50+ agents)**: Monitor usage in Google Cloud Console. Expect $20–$80/mo above the free credit.

**Estimated monthly cost: $0 (covered by $200 Google credit, early stage) → $20–$80/mo at scale**

---

## 5. Email Delivery — Resend

**Current setup**: `EMAIL_PROVIDER=console` in development. Production uses `resend` or `smtp`.

| Plan | Cost | Emails/mo |
|---|---|---|
| Free | $0/mo | 3,000 |
| Pro | $20/mo | 50,000 |
| Scale | $90/mo | 300,000 |

**Usage estimate**: Password reset + trial engagement emails (days 3, 7, 12 — from M8). At 50 agents: ~200 emails/mo.

**Estimated monthly cost: $0 (free tier covers up to 3,000 emails/mo)**

---

## 6. Monitoring & Error Tracking — Sentry

**Current status**: Structured logging (`pino`) is configured. External Sentry error tracking is not yet configured (D05 — scheduled for M14).

| Plan | Cost | Events/mo |
|---|---|---|
| Free (Developer) | $0/mo | 5,000 errors + 10,000 performance transactions |
| Team | $26/mo | 50,000 errors, alerting, integrations |

**Recommendation**: Free plan sufficient for beta. Upgrade to Team ($26/mo) before production launch.

**Estimated monthly cost: $0 (free tier during development and beta)**

---

## 7. AI — Anthropic Claude

**Model**: `claude-haiku-5-5`

**Pricing**:
| Token type | Rate |
|---|---|
| Input | $0.10 / 1M tokens |
| Output | $0.50 / 1M tokens |

> *These are estimates based on small test calls. Real-world costs will vary with prompt length, schema complexity, and call volume.*

**Usage assumptions**: An average AI call (validate, briefing, match) = ~500 input + ~200 output tokens.

| Scenario | Input tokens/mo | Output tokens/mo | Est. cost/mo |
|---|---|---|---|
| 1 agent, 50 calls/day | 750,000 | 300,000 | ~$0.23 |
| 10 agents, 50 calls/day | 7.5M | 3M | ~$2.25 |
| 50 agents, 100 calls/day | 75M | 30M | ~$22.50 |

**Daily limit**: `AI_DAILY_LIMIT_PER_AGENT=100` enforced server-side. Prevents runaway costs from a single agent.

**During Milestone 2**: Developer's own API key used for all connectivity and schema validation testing. No cost to the client.

**Estimated monthly cost: ~$0.14–$0.23/agent at typical usage**

---

## 8. SMS — Twilio A2P 10DLC

**Registration type**: 10DLC (10-digit long code) — standard for US business SMS at scale.

> *Outbound message costs below cover sending confirmation texts only. Inbound replies ($0.0075/SMS) and applicable carrier surcharges are budgeted separately and vary by carrier.*

### One-time Setup Fees

| Item | Cost | When |
|---|---|---|
| Brand registration (A2P) | $4.00 | Once, at Twilio account setup |
| Campaign vetting | $15.00 | Once per use case registered |
| **One-time total** | **$19.00** | — |

### Monthly Recurring

| Item | Cost/month |
|---|---|
| Campaign fee (10DLC) | $10.00/mo |
| Phone number (1×) | $1.00/mo |
| **Monthly base** | **$11.00/mo** |

### Per-Outbound-SMS Usage

| Item | Rate |
|---|---|
| Outbound SMS (US) | $0.0079/SMS |
| Inbound reply (budgeted separately) | $0.0075/SMS |

### Usage Estimates (Outbound Only)

| Scenario | Outbound SMS/mo | Outbound usage cost | Total (base + usage) |
|---|---|---|---|
| 10 agents × 20 tours × 2 confirmations | 400 SMS | $3.16 | ~$14.16/mo |
| 50 agents × 20 tours × 2 confirmations | 2,000 SMS | $15.80 | ~$26.80/mo |
| 100 agents × 30 tours × 2 confirmations | 6,000 SMS | $47.40 | ~$58.40/mo |

**SMS features are scheduled for Milestone 6.** Twilio A2P 10DLC registration requires owner business information (legal name, EIN, website) and takes 1–5 business days to approve after submission.

---

## 9. Domain and SSL

| Item | Cost | Notes |
|---|---|---|
| Domain registration | ~$12–$15/yr | Via Namecheap, GoDaddy, or similar |
| SSL certificate | $0 | Provided free by Vercel, Netlify, and Render |

---

## 10. Total Cost Projections

### Early Beta (1–10 agents)

| Item | Monthly |
|---|---|
| Vercel (frontend) | $0 |
| Netlify Functions (API) | $0 |
| MongoDB Atlas M0 | $0 |
| Google Maps | $0 (within $200 credit) |
| Resend (email) | $0 |
| Sentry | $0 |
| Anthropic AI | ~$0.14–$2 |
| Twilio SMS (after $19 one-time) | $11.00 base + usage |
| **Estimated total** | **~$11–$13/mo** |

### Growing (10–50 agents, SMS active)

| Item | Monthly |
|---|---|
| Vercel Pro | $20 |
| Netlify Pro | $19 |
| MongoDB Atlas M2 | $9 |
| Google Maps (above free credit) | $20–$50 |
| Resend free | $0 |
| Sentry free | $0 |
| Anthropic AI | ~$2–$23 |
| Twilio SMS base + usage | $14–$27 |
| **Estimated total** | **~$84–$148/mo** |

### Production Scale (50–100 agents)

| Item | Monthly |
|---|---|
| Vercel Pro | $20 |
| Netlify Pro | $19 |
| MongoDB Atlas M10 | $57 |
| Google Maps | $50–$150 |
| Resend Pro | $20 |
| Sentry Team | $26 |
| Anthropic AI | ~$23–$45 |
| Twilio SMS base + usage | $27–$58 |
| **Estimated total** | **~$222–$395/mo** |

---

## Notes and Assumptions

1. All prices are based on publicly listed rates as of December 2026 and are subject to change by each provider.
2. Google Maps costs are highly dependent on feature usage patterns; monitor monthly in Google Cloud Console.
3. AI costs are estimates based on small test calls. Actual prompt length in production AI features (M12–M13) will be longer and costs will be higher.
4. SMS inbound reply costs and carrier surcharges are not included in outbound estimates above.
5. Twilio A2P 10DLC registration requires owner business information and takes 1–5 business days. Plan for this lead time before Milestone 6.
6. Database storage costs assume normal usage patterns. AI usage records auto-expire after 90 days.

---

*Operating cost assessment prepared as part of Milestone 2 — Baseline Audit, Requirements Assessment & AI Validation.*
