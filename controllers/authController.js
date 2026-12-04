import { authenticateUser, registerUser } from '../services/authService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearAuthCookie, setAuthCookie } from '../utils/token.js';
import { validateLogin, validateRegistration } from '../utils/validators.js';

export const register = asyncHandler(async (req, res) => {
  const user = await registerUser(validateRegistration(req.body));
  sendSuccess(res, {
    statusCode: 201,
    message: 'Account created. You can now sign in.',
    data: { user },
  });
});

export const login = asyncHandler(async (req, res) => {
  const user = await authenticateUser(validateLogin(req.body));
  setAuthCookie(res, user.id);
  sendSuccess(res, { message: 'Signed in successfully.', data: { user } });
});

export const me = (req, res) => {
  sendSuccess(res, { data: { user: req.user } });
};

export const logout = (req, res) => {
  clearAuthCookie(res);
  sendSuccess(res, { message: 'Signed out successfully.' });
};
