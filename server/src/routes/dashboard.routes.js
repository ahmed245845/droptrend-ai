import { Router } from 'express';
import { dashboardController } from '../controllers/dashboard.controller.js';
import { optionalAuthenticateToken } from '../middleware/auth.js';

const router = Router();

// GET /api/v1/dashboard/stats — Aggregated seller & discovery stats
router.get('/stats', optionalAuthenticateToken, dashboardController.getStats);

export default router;

