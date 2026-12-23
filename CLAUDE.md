# TourPulse AI

PWA for real-estate agents: properties, clients, tour scheduling, route optimization, showing requests, mileage log.
Specs live in `.specs/` (gitignored); see `HANDOVER.md` for status and open items.

## Layout (npm workspaces)
- `packages/shared` — zod schemas, enums, routing engine, deep links. Must be built before api/web (`npm run build -w packages/shared`; root scripts do it automatically).
- `apps/api` — Express 5 + Mongoose. One module per feature: `*.model|service|controller|routes|mapper.ts`.
- `apps/web` — React 19 + Vite + Tailwind PWA, react-query, react-hook-form + zod.

## Commands
- `npm run dev:api` (:4000), `npm run dev:web` (:5173, proxies /api)
- `npm run typecheck`, `npm test`, `npm run lint`, `npm run format`
- `npm run seed:staging -w apps/api` — demo account (blocked in production)

## Conventions
- Requires Node 24. Env is validated in `apps/api/src/config/env.ts`; template in `.env.example`.
- Lockbox/gate codes are encrypted at rest (`CODES_ENCRYPTION_KEY`) — never log them or return them outside the explicit reveal paths.
- One deployment: the API also serves the built SPA (`Dockerfile`, `render.yaml`). Health: `GET /api/health`.
- Mobile layout has a fixed bottom tab bar (`AppLayout.tsx`); pages must leave room for it incl. safe-area inset.
