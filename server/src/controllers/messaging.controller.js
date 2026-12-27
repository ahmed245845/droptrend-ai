import { messagingService } from '../services/messaging.service.js';
import { validateNotificationPayload } from '../validators/messaging.validator.js';

export const messagingController = {
  /**
   * GET /api/v1/notifications
   * List notifications for logged-in user with pagination and unread counts
   */
  async getNotifications(req, res, next) {
    try {
      const userId = req.user.id;
      const { unread_only, limit, page } = req.query;

      const result = await messagingService.getUserNotifications(userId, {
        unreadOnly: unread_only === 'true' || unread_only === '1',
        limit,
        page
      });

      return res.status(200).json({
        success: true,
        ...result
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * PATCH /api/v1/notifications/:id/read
   * Mark a single notification as read
   */
  async markRead(req, res, next) {
    try {
      const userId = req.user.id;
      const notificationId = Number(req.params.id);

      if (!Number.isInteger(notificationId) || notificationId <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'Valid notification ID is required.'
          }
        });
      }

      const result = await messagingService.markAsRead(notificationId, userId);
      return res.status(200).json({
        success: true,
        message: 'Notification marked as read.',
        ...result
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * PATCH /api/v1/notifications/read-all
   * Mark all notifications as read for current user
   */
  async markAllRead(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await messagingService.markAllAsRead(userId);

      return res.status(200).json({
        success: true,
        message: 'All notifications marked as read.',
        ...result
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/notifications/send
   * Dispatch a notification to the authenticated user
   */
  async sendNotification(req, res, next) {
    try {
      const userId = req.user.id;
      const validation = validateNotificationPayload(req.body);

      if (!validation.isValid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Notification validation failed.',
            details: validation.errors
          }
        });
      }

      const { channel, type, title, message, metadata } = validation.clean;

      const result = await messagingService.sendNotification({
        userId,
        channel,
        type,
        title,
        message,
        metadata
      });

      return res.status(201).json({
        success: true,
        message: 'Notification queued and recorded successfully.',
        data: result
      });
    } catch (err) {
      next(err);
    }
  }
};

