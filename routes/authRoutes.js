import { Router } from 'express';
import { login, logout, me, register } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = Router();
const credentialLimiter = rateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });

router.post('/register', credentialLimiter, register);
router.post('/login', credentialLimiter, login);
router.get('/me', requireAuth, me);
// Logout needs no valid token: clearing an expired cookie must also work.
router.post('/logout', logout);

export default router;
