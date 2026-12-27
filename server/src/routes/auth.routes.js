import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authController } from '../controllers/auth.controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// Rate limiter for authentication attempts (Brute-force protection)
// Skip rate limiting during automated test suite execution (NODE_ENV === 'test')
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // 30 attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test',
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many authentication attempts. Please try again after 15 minutes.'
    }
  }
});

// POST /api/v1/auth/register
router.post('/register', authLimiter, authController.register);

// POST /api/v1/auth/login
router.post('/login', authLimiter, authController.login);

// GET /api/v1/auth/me (Protected)
router.get('/me', authenticateToken, authController.getMe);

// POST /api/v1/auth/logout (Protected)
router.post('/logout', authenticateToken, authController.logout);

export default router;

