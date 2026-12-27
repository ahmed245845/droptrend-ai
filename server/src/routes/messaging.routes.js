import { Router } from 'express';
import { messagingController } from '../controllers/messaging.controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// All notification routes require authenticated user
router.use(authenticateToken);

router.get('/', messagingController.getNotifications);
router.post('/send', messagingController.sendNotification);
router.patch('/read-all', messagingController.markAllRead);
router.patch('/:id/read', messagingController.markRead);

export default router;

