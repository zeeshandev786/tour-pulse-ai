import { completePastTours } from '../modules/tours/tours.service.js';
import type { ScheduledJob } from './scheduler.js';

const EVERY_15_MINUTES = 15 * 60 * 1000;

export const completePastToursJob: ScheduledJob = {
  name: 'complete-past-tours',
  everyMs: EVERY_15_MINUTES,
  run: async (now) => {
    await completePastTours(now);
  },
};
