import { Router } from 'express';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { aiController } from '../controllers/ai.controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// All AI operations require authenticated seller/admin access and rate limiting
router.use(authenticateToken);
router.use(aiRateLimiter);

router.post('/description', aiController.generateDescription);
router.post('/summary', aiController.generateSummary);
router.post('/pros-cons', aiController.generateProsAndCons);
router.post('/recommendations', aiController.generateRecommendations);
router.post('/explain-score', aiController.explainOpportunityScore);

export default router;

