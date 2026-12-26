import { AppError } from './errors';

/**
 * Counts attempts in memory: enough for one server, reset on restart.
 * Behind several servers, move the counters to the database.
 */
const windows = new Map<string, { count: number; until: number }>();

export function limit(key: string, max: number, seconds: number, message = 'Trop d’essais. Attendez quelques minutes.') {
  const now = Date.now();
  if (windows.size > 5000) for (const [k, w] of windows) if (w.until < now) windows.delete(k);
  const current = windows.get(key);
  if (!current || current.until < now) {
    windows.set(key, { count: 1, until: now + seconds * 1000 });
    return;
  }
  if (++current.count > max) throw new AppError(message, 429);
}

/** The proxy (Caddy) replaces this header, so its last value is the real visitor. */
export const visitor = (request: Request) =>
  request.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'local';
