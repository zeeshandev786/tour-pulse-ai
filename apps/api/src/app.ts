import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { requestLogger } from './lib/logger.js';
import { errorHandler } from './lib/errors.js';
import { globalLimiter } from './lib/rate-limit.js';
import { isDbUp } from './db/mongoose.js';
import { requireAuth } from './lib/auth-middleware.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { geoRouter } from './modules/geo/geo.routes.js';
import { propertiesRouter } from './modules/properties/properties.routes.js';
import { clientsRouter } from './modules/clients/clients.routes.js';
import { toursRouter } from './modules/tours/tours.routes.js';
import { agendaRouter } from './modules/agenda/agenda.routes.js';
import { statsRouter } from './modules/stats/stats.routes.js';
import { mileageRouter } from './modules/mileage/mileage.routes.js';
import { betaRouter } from './modules/beta/beta.routes.js';
import { aiRouter } from './modules/ai/ai.routes.js';
import pkg from '../package.json' with { type: 'json' };

// When bundled to CJS by esbuild (Netlify Functions), import.meta.url is undefined.
// Guard with try/catch — webDist will be '' so fs.existsSync returns false and the
// static-file block is skipped (Netlify CDN serves the frontend directly).
const webDist = (() => {
  try {
    return path.join(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist');
  } catch {
    return '';
  }
})();

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", 'maps.googleapis.com'],
          styleSrc: ["'self'", "'unsafe-inline'", 'fonts.googleapis.com'],
          fontSrc: ["'self'", 'fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'maps.gstatic.com', 'maps.googleapis.com', '*.googleusercontent.com'],
          connectSrc: ["'self'", 'maps.googleapis.com'],
        },
      },
    }),
  );
  app.use(compression());
  app.use(requestLogger);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(globalLimiter);

  app.use('/api/auth', authRouter);
  app.use('/api/me', requireAuth, usersRouter);
  app.use('/api/geo', requireAuth, geoRouter);
  app.use('/api/properties', requireAuth, propertiesRouter);
  app.use('/api/clients', requireAuth, clientsRouter);
  app.use('/api/tours', requireAuth, toursRouter);
  app.use('/api/agenda', requireAuth, agendaRouter);
  app.use('/api/stats', requireAuth, statsRouter);
  app.use('/api/mileage', requireAuth, mileageRouter);
  app.use('/api/beta', betaRouter);
  app.use('/api/ai', aiRouter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', db: isDbUp() ? 'up' : 'down', version: pkg.version });
  });

  app.get('/api/config', (_req, res) => {
    res.json({
      mapsBrowserKey: env.GOOGLE_MAPS_BROWSER_KEY,
      mapsMapId: env.GOOGLE_MAPS_MAP_ID,
      maxStopsPerTour: env.MAX_STOPS_PER_TOUR,
      trafficAware: env.ROUTES_TRAFFIC_AWARE,
    });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found' } });
  });

  if (fs.existsSync(webDist)) {
    // Hashed filenames under /assets are safe to cache forever; everything else (manifest, sw.js,
    // icons, index.html) must revalidate so PWA updates and icon changes aren't stuck client-side.
    app.use('/assets', express.static(path.join(webDist, 'assets'), { maxAge: '1y', immutable: true }));
    app.use(express.static(webDist, { index: false, maxAge: 0 }));
    app.get('/{*splat}', (_req, res) => {
      res.set('Cache-Control', 'no-cache');
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  app.use(errorHandler);

  return app;
}
