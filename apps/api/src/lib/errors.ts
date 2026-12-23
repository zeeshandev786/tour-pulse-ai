import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { createLogger } from './logger.js';

const logger = createLogger('Error');

export const ERROR_STATUS = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  PLAN_REQUIRED: 403,
  TOKEN_EXPIRED: 401,
  INVALID_CREDENTIALS: 401,
  INVALID_REFRESH: 401,
  NOT_FOUND: 404,
  EMAIL_TAKEN: 409,
  PROPERTY_DUPLICATE: 409,
  TOUR_NOT_EDITABLE: 409,
  INVALID_STATUS_TRANSITION: 409,
  TOUR_NOT_READY: 409,
  TOO_MANY_STOPS: 422,
  PLACE_NOT_FOUND: 422,
  ROUTE_NOT_FOUND: 422,
  INVALID_WINDOW: 422,
  RATE_LIMITED: 429,
  DAILY_LIMIT_REACHED: 429,
  BETA_DUPLICATE: 409,
  MAPS_NOT_CONFIGURED: 503,
  GOOGLE_API_ERROR: 502,
  INTERNAL: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

export class AppError extends Error {
  code: ErrorCode;
  status: number;
  details?: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = ERROR_STATUS[code];
    this.details = details;
  }
}

export const notFound = () => new AppError('NOT_FOUND', 'Not found');

function zodIssues(err: ZodError) {
  return err.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    if (err.status >= 500) logger.error(`${req.method} ${req.originalUrl} -> ${err.status}: ${err.message}`, err);
    res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    return;
  }
  if (err instanceof ZodError) {
    res
      .status(400)
      .json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: { issues: zodIssues(err) } } });
    return;
  }
  logger.error(`${req.method} ${req.originalUrl} -> 500 unhandled`, err);
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
}
