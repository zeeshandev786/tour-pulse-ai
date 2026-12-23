import { env } from './config/env.js';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './db/mongoose.js';
import { createLogger } from './lib/logger.js';
import { startScheduler } from './jobs/scheduler.js';
import { completePastToursJob } from './jobs/complete-past-tours.job.js';

const logger = createLogger('Server');

async function main() {
  await connectDB();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`API listening on port ${env.PORT}`);
  });

  const stopScheduler = startScheduler([completePastToursJob]);

  const shutdown = async (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    stopScheduler();
    const forceExit = setTimeout(() => process.exit(1), 10_000);
    server.close(async () => {
      clearTimeout(forceExit);
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

main().catch((err) => {
  logger.error('Failed to start server', err);
  process.exit(1);
});
