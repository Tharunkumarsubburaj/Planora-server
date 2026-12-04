import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence in addition to SameSite cookies: browsers always send Origin on
 * cross-origin state-changing requests, so unknown origins are refused. Requests
 * without an Origin header (curl, Postman) are not browser-driven and pass.
 */
export function originGuard(req, res, next) {
  const origin = req.get('origin');
  if (!SAFE_METHODS.has(req.method) && origin && !env.clientOrigins.includes(origin)) {
    return next(new ApiError(403, 'Request origin is not allowed.'));
  }
  return next();
}
