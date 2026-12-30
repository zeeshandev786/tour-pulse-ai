import type { Request, Response, NextFunction } from 'express';
import { validateAiConnectivity } from './ai.service.js';
import { AiUsage } from './ai.usage.model.js';
export async function validate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const agentId = (req as Request & { user?: { id: string } }).user?.id;
    const result = await validateAiConnectivity(agentId);
    res.json({ status: 'ok', ...result });
  } catch (err) {
    next(err);
  }
}

export async function usageSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const agentId = (req as Request & { user: { id: string } }).user.id;

    const rows = await AiUsage.aggregate([
      { $match: { agentId } },
      {
        $group: {
          _id: '$feature',
          calls: { $sum: 1 },
          successfulCalls: { $sum: { $cond: ['$success', 1, 0] } },
          totalInputTokens: { $sum: '$inputTokens' },
          totalOutputTokens: { $sum: '$outputTokens' },
          avgDurationMs: { $avg: '$durationMs' },
          lastUsed: { $max: '$createdAt' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ agentId, usage: rows });
  } catch (err) {
    next(err);
  }
}
