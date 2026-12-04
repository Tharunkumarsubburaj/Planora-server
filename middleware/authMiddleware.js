import { findUserById } from '../services/authService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AUTH_COOKIE, clearAuthCookie, verifyToken } from '../utils/token.js';

export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) throw new ApiError(401, 'Please sign in to continue.');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    clearAuthCookie(res);
    throw new ApiError(401, 'Your session has expired. Please sign in again.');
  }

  const user = await findUserById(Number(payload.sub));
  if (!user) {
    clearAuthCookie(res);
    throw new ApiError(401, 'This account no longer exists.');
  }

  req.user = user;
  next();
});
