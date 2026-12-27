import { Router } from 'express';
import { jobController } from '../controllers/job.controller.js';
import { authenticateToken } from '../middleware/auth.js';
import { jobRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Background job endpoints are protected
router.use(authenticateToken);

router.post('/enqueue', jobRateLimiter, jobController.enqueue);
router.get('/my-jobs', jobController.getMyJobs);
router.get('/:id/status', jobController.getStatus);
router.post('/process-next', jobController.processNext);

export default router;

