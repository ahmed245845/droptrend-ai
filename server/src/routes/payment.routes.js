import { Router } from 'express';
import { paymentController } from '../controllers/payment.controller.js';
import { authenticateToken } from '../middleware/auth.js';
import { paymentRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public plan catalog
router.get('/plans', paymentController.getPlans);

// Webhook endpoint (signature verified inside controller)
router.post('/webhook', paymentController.handleWebhook);

// Authenticated user checkout and subscription status
router.post('/checkout', authenticateToken, paymentRateLimiter, paymentController.createCheckout);
router.get('/subscription', authenticateToken, paymentController.getUserSubscription);

export default router;

