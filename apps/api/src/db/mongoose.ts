import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { createLogger } from '../lib/logger.js';

const logger = createLogger('DB');

mongoose.set('strictQuery', true);

export async function connectDB(uri: string = env.MONGODB_URI): Promise<typeof mongoose> {
  await mongoose.connect(uri, {
    // autoIndex is fine for staging/dev; production syncs indexes explicitly during deploy (see 10_deployment_and_env.md)
    autoIndex: env.NODE_ENV !== 'production',
  });
  logger.info('MongoDB connected');
  return mongoose;
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}

export function isDbUp(): boolean {
  return mongoose.connection.readyState === 1;
}
