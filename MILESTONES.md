# TourPulse AI — Development Milestones

**Total Cost:** $1,400 USD (14 × $100)
**Prepared by:** Ehtesham Ali — Full Stack / AI Engineer
**Date:** 10 December 2026

---

## Milestone 1 — Two Public Landing Pages & Beta Registration ✅ COMPLETE
**Payment:** $100 | **Duration:** 2 days

- General TourPulse AI landing page (responsive, value proposition, features, pricing, beta form)
- Elite Luxury Kit promotional landing page (offer, 50% discount for $49/$69 plans, beta form)
- Stripe discount configuration deferred to Milestone 7

---

## Milestone 2 — Existing Codebase Audit, Baseline & Early AI Validation
**Payment:** $100 | **Duration:** 2 days

- Review existing frontend, backend, database and deployment
- Establish a reproducible build
- Run existing automated tests and document results
- Review authentication, tour management, routing and encrypted access-code handling
- Verify Google Maps configuration and investigate existing property-creation issue
- Create requirements register for A01–A14, B-Level, C01–C10, Q01–Q14 and AI01–AI07
- Identify incomplete functionality, defects and external dependencies
- Begin shared AI infrastructure integration
- Validate connectivity to selected AI provider
- Test a structured AI response using server-side integration and schema validation
- Establish initial approach to AI usage tracking, error handling and secure data handling

**Acceptance:** Owner receives baseline audit and requirements register, plus evidence of initial working AI integration test.

---

## Milestone 3 — Google Maps, Property Data & Route Integration
**Payment:** $100 | **Duration:** 2 days

- Configure Google Places and Routes integrations
- Verify property address autocomplete and place details
- Connect route calculations to existing routing engine
- Verify travel-time and distance calculations
- Test route data against available staging properties
- Check existing route functionality remains intact

**Acceptance:** Property search and route calculations work with valid Google Maps credentials and test data.

---

## Milestone 4 — Calendar Synchronisation
**Payment:** $100 | **Duration:** 2 days

- Integrate Google Calendar and Microsoft Outlook connection flows
- Store agent calendar credentials securely
- Read calendar busy periods when calculating available appointment slots
- Create, update and cancel confirmed tour events
- Handle reconnecting and revoking calendar access
- Prevent duplicate calendar events
- Avoid overwriting external calendar events without permission

**Acceptance:** Connected calendars correctly affect availability and confirmed appointments are synchronised.

---

## Milestone 5 — Public Booking & Scheduling
**Payment:** $100 | **Duration:** 2 days

- Create individual public booking links using /book/:slug
- Allow buyers to select dates and available appointment slots
- Account for calendar commitments and travel buffers
- Collect buyer details and create tour bookings
- Add booking confirmation and calendar holds
- Prevent conflicting simultaneous bookings
- Include agent branding where supported by selected plan

**Acceptance:** A buyer can book an available appointment, and conflicting bookings are rejected.

---

## Milestone 6 — Twilio SMS Automation
**Payment:** $100 | **Duration:** 2 days

- Integrate server-side Twilio SMS delivery
- Send showing confirmation messages
- Process buyer confirmation and rescheduling replies
- Handle unanswered confirmation requests
- Notify agents when action is required
- Include STOP, START and HELP handling
- Respect configured quiet hours and consent records
- Handle delivery failures and email fallback where configured

**Acceptance:** SMS messages and inbound responses demonstrated using an approved Twilio configuration.

---

## Milestone 7 — Stripe Billing & Elite Luxury Kit Promotion
**Payment:** $100 | **Duration:** 2 days

- Configure Basic ($39), Professional ($49) and Premium ($69) plans
- Implement 14-day trial
- Integrate subscription status and signed Stripe webhooks
- Provide customer billing and cancellation access
- Configure Elite Luxury Kit promotion (50% off $49/$69 for first 3 paid months; $39 excluded)
- Automatically return eligible subscriptions to normal pricing from month four
- Owner-manageable promotion controls
- Implement agreed three-day refund workflow (subject to owner approval of eligibility rules)

**Acceptance:** Test subscriptions, promotional discounts and agreed refund workflow demonstrated.

---

## Milestone 8 — Trial Emails & Lead Intake
**Payment:** $100 | **Duration:** 2 days

- Trial engagement emails for days 3, 7 and 12
- Calendar connection reminders
- Booking-link prompts
- Trial expiry and charge-date reminders
- Documented lead intake endpoint
- Zillow notification email parsing (where email format and access available)
- Webhook/Zapier-compatible lead intake for KVCore and LionDesk

**Acceptance:** Scheduled trial emails and supported lead intake methods demonstrated in staging.

---

## Milestone 9 — Geolocation & Secure Property Access
**Payment:** $100 | **Duration:** 2 days

- Location-based access to showing instructions
- Detect when authorised agent is near next property (configurable default 150m radius)
- Display lockbox, gate and showing instructions
- Keep manual access available if location permission unavailable
- Preserve encrypted access-code storage
- Ensure access codes never sent to AI providers or exposed in logs

**Acceptance:** Location-based and manual access flows work, access codes remain protected.

---

## Milestone 10 — Team & Brokerage Functionality
**Payment:** $100 | **Duration:** 2 days

- Team invitations
- Owner, manager and agent roles
- Authorised team calendar visibility
- Showing activity by team member
- Agreed lead-allocation logic
- Role-based access restrictions
- Team and brokerage workflow review
- Agreed team seat and billing structure documented

**Acceptance:** Team members can access only information and actions permitted by their roles.

---

## Milestone 11 — Affiliate Referral Tracking, Commission Calculation & Account Security
**Payment:** $100 | **Duration:** 2 days

- Unique affiliate referral identifiers and tracking links
- Registration and eligible subscription attribution
- Configurable commission rates (owner-approved policy)
- Commission calculation against eligible paid subscriptions
- Cancellation, refund and reversal handling per approved policy
- Affiliate commission ledger and reporting for owner
- Referral and commission display in administration view
- Two-factor authentication review and implementation
- Role-based access and account security check

**Acceptance:** Referral attribution and commission calculations demonstrated. Agreed 2FA flow demonstrated.

---

## Milestone 12 — AI Features: AI01, AI02 & AI03
**Payment:** $100 | **Duration:** 2 days

**AI01 — Shared AI Infrastructure**
- Server-side AI integration, structured responses, prompt management and versioning
- Usage limits, error handling, provider fallback, per-agent tracking, personal data minimisation

**AI02 — Daily AI Briefing**
- Summarise daily schedule, unconfirmed appointments, conflicts, travel time, overdue follow-ups
- Link recommendations to underlying records

**AI03 — Buyer-Property Matching**
- Match buyer preferences against agent's own property inventory
- Rank suitable properties, explain matching strengths, avoid fabricated listings

**Acceptance:** All three features demonstrated against staging data with validation and account isolation.

---

## Milestone 13 — AI Features: AI04, AI05, AI06 & AI07
**Payment:** $100 | **Duration:** 2 days

**AI04 — Post-Tour Intelligence**
- Capture buyer feedback per stop, summarise interest/objections, identify patterns, suggest next steps

**AI05 — Personalised Follow-Up Drafts**
- Generate editable email and SMS drafts using authorised tour history, require agent approval before sending

**AI06 — Ask TourPulse AI**
- Conversational assistant for schedules, availability, matches and performance (read-only by default)

**AI07 — Proactive Recommendations**
- Detect overdue follow-ups, schedule gaps, disrupted tours, overdue confirmations

**Acceptance:** All four features demonstrated with staging data, permissions, confirmation controls and safe fallback.

---

## Milestone 14 — Final QA, Beta Corrections, Production & Handover
**Payment:** $100 | **Duration:** 2 days (after beta testing period)

- End-to-end acceptance tests
- Verify all A01–A14, B-Level, C01–C10, Q01–Q14 and AI01–AI07 requirements
- Responsive layout and PWA review
- Production configuration, SSL and monitoring
- Backup configuration and restoration documentation
- Beta defect corrections
- Full source code committed to owner's private GitHub
- Dated source-code ZIP
- Environment-variable documentation (without secrets)
- Setup, deployment and rollback instructions
- API, webhook and architecture documentation

**Acceptance:** Owner receives final handover package, test evidence and list of any remaining external dependencies.

---

## Beta Testing Period (separate from milestones)
**Duration:** 10–15 working days after Milestone 13
- Up to 5 genuine practising US real estate agents
- Covers all core workflows end-to-end
- Defects documented and corrected before Milestone 14 final acceptance

---

## Payment Summary

| # | Deliverable | Status | Payment |
|---|---|---|---|
| 1 | Two landing pages & beta registration | ✅ Complete | $100 |
| 2 | Audit, baseline & early AI validation | 🔄 In Progress | $100 |
| 3 | Google Maps & route integration | ⏳ Pending | $100 |
| 4 | Calendar synchronisation | ⏳ Pending | $100 |
| 5 | Public booking & scheduling | ⏳ Pending | $100 |
| 6 | Twilio SMS automation | ⏳ Pending | $100 |
| 7 | Stripe billing & Elite promotion | ⏳ Pending | $100 |
| 8 | Trial emails & lead intake | ⏳ Pending | $100 |
| 9 | Geolocation & secure access | ⏳ Pending | $100 |
| 10 | Team & brokerage functionality | ⏳ Pending | $100 |
| 11 | Affiliate commissions & account security | ⏳ Pending | $100 |
| 12 | AI01, AI02 & AI03 | ⏳ Pending | $100 |
| 13 | AI04, AI05, AI06 & AI07 | ⏳ Pending | $100 |
| 14 | Final QA, beta corrections & handover | ⏳ Pending | $100 |
| | **Total** | | **$1,400** |

---

## Owner Decisions Required (before relevant milestones)
- Stripe team seat-billing rules (M7/M10)
- Three-day refund eligibility and approval rules (M7)
- Elite Luxury Kit promotion eligibility and reuse rules (M7)
- Affiliate commission percentage, attribution period and payout policy (M11)
- Twilio US business registration and A2P 10DLC approval (M6)
- Zillow, KVCore and LionDesk access/authorisations (M8)
- AI model provider and account confirmation (M2/M12)
- Annual plan pricing and international launch requirements (M7+)
- Google Maps, Render, MongoDB, Stripe, Twilio, email and domain credentials (various)
- Beta participant incentives or recruitment budget approval (beta period)
