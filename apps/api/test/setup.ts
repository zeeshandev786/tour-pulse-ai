import { afterAll, afterEach, beforeAll } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { FakeGeoProvider } from './fakes/fake-geo-provider.js';

// Set before any test file imports src/config/env.ts, which parses process.env once at module load.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL ??= 'silent';
process.env.APP_URL ??= 'http://localhost:4000';
process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/tourpulse-test-placeholder'; // unused: setup.ts connects mongoose itself
process.env.JWT_ACCESS_SECRET ??= 'test-jwt-access-secret-please-ignore-0123456789';
process.env.CODES_ENCRYPTION_KEY ??= Buffer.alloc(32, 7).toString('base64');
process.env.GOOGLE_MAPS_SERVER_KEY ??= 'test-server-key';
process.env.GOOGLE_MAPS_BROWSER_KEY ??= 'test-browser-key';
process.env.GOOGLE_MAPS_MAP_ID ??= 'test-map-id';
process.env.EMAIL_FROM ??= 'TourPulse <no-reply@test.tourpulse.dev>';
process.env.OPTIMIZE_DAILY_LIMIT ??= '3'; // small on purpose so the daily-limit test doesn't need 50 calls

let mongod: MongoMemoryServer;

// Every test defaults to this fake instead of ever calling real Google APIs; test files that need
// specific places/routes import this same binding (`import { fakeGeoProvider } from '../../../test/setup.js'`)
// and call `.addPlace(...)` etc. — read it inside a test body, not at their own module top level,
// so they see the live value ESM assigns below (after env vars are set, avoiding import-hoisting order issues).
export let fakeGeoProvider: FakeGeoProvider;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  // Dynamic import: config/env.ts (pulled in transitively) must only load after the env vars above are set.
  const { setGeoProvider } = await import('../src/modules/geo/geo.service.js');
  fakeGeoProvider = new FakeGeoProvider();
  setGeoProvider(fakeGeoProvider);
}, 60_000);

afterEach(async () => {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
  fakeGeoProvider.places.clear();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
