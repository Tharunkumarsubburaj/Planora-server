import { ApiError } from '../utils/ApiError.js';

/**
 * Small in-memory limiter that slows password guessing. It is per process; use a
 * shared store if you run several instances.
 */
export function rateLimiter({ windowMs, max }) {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) {
      for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
    }

    const key = `${req.ip}:${req.path}`;
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return next(new ApiError(429, 'Too many attempts. Please wait a few minutes and try again.'));
    }
    return next();
  };
}
