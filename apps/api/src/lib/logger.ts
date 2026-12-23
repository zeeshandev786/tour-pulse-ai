import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';

type LogLevel = 'info' | 'warn' | 'error';

const RANK: Record<LogLevel, number> = { info: 0, warn: 1, error: 2 };
const CONSOLE_METHOD: Record<LogLevel, (...args: unknown[]) => void> = {
  info: console.log,
  warn: console.warn,
  error: console.error,
};

function timestamp(): string {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return (
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ` +
    `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
  );
}

// LOG_LEVEL: 'silent' mutes everything; 'warn'/'error' raise the floor; anything else logs all.
function enabled(level: LogLevel): boolean {
  const min = env.LOG_LEVEL;
  if (min === 'silent') return false;
  return RANK[level] >= (RANK[min as LogLevel] ?? 0);
}

function write(level: LogLevel, service: string, message: string, args: unknown[]): void {
  if (enabled(level)) CONSOLE_METHOD[level](`[${timestamp()}] [${level.toUpperCase()}] [${service}] ${message}`, ...args);
}

export interface Logger {
  info(message: string, ...args: unknown[]): void;
  warn(message: string, ...args: unknown[]): void;
  error(message: string, ...args: unknown[]): void;
}

/** Service-tagged logger: `createLogger('Auth')` -> `[2026-10-01 16:32:10] [INFO] [Auth] message` */
export function createLogger(service: string): Logger {
  return {
    info: (message, ...args) => write('info', service, message, args),
    warn: (message, ...args) => write('warn', service, message, args),
    error: (message, ...args) => write('error', service, message, args),
  };
}

const http = createLogger('HTTP');

/** Per-request log on response finish: `METHOD url status - N ms` (4xx = WARN, 5xx = ERROR). */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  res.on('finish', () => {
    const level: LogLevel = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    http[level](`${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start} ms`);
  });
  next();
}
