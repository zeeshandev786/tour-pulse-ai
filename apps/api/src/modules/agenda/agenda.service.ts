import type { Types } from 'mongoose';
import { todayLocal } from '../../lib/time.js';
import { getAgentTimezone } from '../users/users.service.js';
import { Tour, type TourDoc } from '../tours/tour.model.js';

export async function getAgenda(
  agentId: Types.ObjectId | string,
  date?: string,
): Promise<{ date: string; timezone: string; tours: TourDoc[] }> {
  const timezone = await getAgentTimezone(agentId);
  const localDate = date ?? todayLocal(timezone);
  const tours = await Tour.find({ agentId, localDate, status: { $ne: 'cancelled' } }).sort({ startAt: 1 });
  return { date: localDate, timezone, tours };
}
