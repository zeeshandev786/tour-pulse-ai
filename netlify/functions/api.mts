/**
 * Netlify Function — wraps the Express app with serverless-http.
 *
 * Build order enforced by netlify.toml:
 *   1. @tourpulse/shared  → packages/shared/dist
 *   2. @tourpulse/api     → apps/api/dist      (esbuild imports from here at function-bundle time)
 *   3. @tourpulse/web     → apps/web/dist       (served as static files by Netlify CDN)
 *
 * The Express app skips its built-in static-file serving (apps/web/dist)
 * because fs.existsSync returns false inside the function sandbox —
 * Netlify CDN already handles all non-/api/* routes.
 */

import mongoose from 'mongoose';
import serverless from 'serverless-http';
import { createApp } from '../../apps/api/src/app.js';
import { connectDB } from '../../apps/api/src/db/mongoose.js';

// createApp() is cheap (no I/O) — safe to call at module load so the
// Lambda container reuses the same Express instance across warm invocations.
const app = createApp();
const serve = serverless(app);

// Module-level flag: true once the first connectDB() resolves.
// Netlify reuses warm containers, so subsequent requests skip reconnection.
let dbReady = false;

export const handler = async (event: any, context: any) => {
  // Prevent Lambda from waiting for open MongoDB connections before returning.
  context.callbackWaitsForEmptyEventLoop = false;

  if (!dbReady || mongoose.connection.readyState !== 1) {
    await connectDB();
    dbReady = true;
  }

  return serve(event, context);
};
