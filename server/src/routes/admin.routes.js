import { Router } from 'express';
import { adminController } from '../controllers/admin.controller.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

// All administrative routes require valid authentication AND 'admin' role
router.use(authenticateToken);
router.use(requireRole('admin'));

// 1. Platform-wide governance overview and catalog metrics
router.get('/overview', adminController.getOverview);

// 2. User directory and account governance
router.get('/users', adminController.getUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);

// 3. Background jobs telemetry and failure logs
router.get('/jobs/telemetry', adminController.getJobTelemetry);

// 4. Financial revenue analytics and subscription plan adoption
router.get('/financials', adminController.getFinancials);

export default router;
