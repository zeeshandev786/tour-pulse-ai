import { AppError } from './errors.js';

const RETRY_DELAYS_MS = [300, 900];
const TIMEOUT_MS = 8_000;

/** Retries network errors, 429 and 5xx per 05_backend_modules.md §3; throws GOOGLE_API_ERROR once retries are exhausted. */
export async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      if (res.status === 429 || res.status >= 500) {
        lastError = new Error(`Google API responded ${res.status}`);
      } else {
        return res;
      }
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timeout);
    }
    const delay = RETRY_DELAYS_MS[attempt];
    if (delay !== undefined) await new Promise((resolve) => setTimeout(resolve, delay));
  }
  throw new AppError('GOOGLE_API_ERROR', 'Google Maps API request failed', { cause: String(lastError) });
}
