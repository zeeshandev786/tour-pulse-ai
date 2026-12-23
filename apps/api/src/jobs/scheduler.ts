import { createLogger } from '../lib/logger.js';

const logger = createLogger('Jobs');

export type ScheduledJob = { name: string; everyMs: number; run: (now: Date) => Promise<void> };

/** setInterval per job, skipping a tick if the previous run is still in flight. Returns a stop function. */
export function startScheduler(jobs: ScheduledJob[]): () => void {
  const timers = jobs.map((job) => {
    let running = false;
    const timer = setInterval(() => {
      if (running) return;
      running = true;
      const startedAt = Date.now();
      job
        .run(new Date())
        .then(() => logger.info(`Job ${job.name} completed in ${Date.now() - startedAt} ms`))
        .catch((err) => logger.error(`Job ${job.name} failed`, err))
        .finally(() => {
          running = false;
        });
    }, job.everyMs);
    return timer;
  });

  return () => {
    for (const timer of timers) clearInterval(timer);
  };
}
