import { Router } from 'express';
import { profitEstimateController } from '../controllers/profitEstimate.controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// Protect all profit-estimate routes with JWT authentication
router.use(authenticateToken);

// POST /api/v1/profit-estimates — Create & save new estimate
router.post('/', profitEstimateController.createEstimate);

// GET /api/v1/profit-estimates — List user's isolated estimates
router.get('/', profitEstimateController.getEstimates);

// GET /api/v1/profit-estimates/:id — Retrieve single estimate with ownership check
router.get('/:id', profitEstimateController.getEstimateById);

// DELETE /api/v1/profit-estimates/:id — Delete estimate with ownership check
router.delete('/:id', profitEstimateController.deleteEstimate);

export default router;

