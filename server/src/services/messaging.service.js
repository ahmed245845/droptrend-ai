import pool from '../config/db.js';
import dotenv from 'dotenv';
dotenv.config();

const MESSAGING_PROVIDER = (process.env.MESSAGING_PROVIDER || 'console').toLowerCase();

/**
 * Multi-Channel Messaging and Notification Service
 * Supports console, email_mock, whatsapp_mock adapters,
 * with database persistence and resilient error handling.
 */
export const messagingService = {
  /**
   * Send notification via configured provider adapter and store in database
   */
  async sendNotification({
    userId,
    channel = 'in_app',
    type = 'SYSTEM_ALERT',
    title,
    message,
    metadata = {}
  }) {
    if (!userId || !title || !message) {
      const err = new Error('userId, title, and message are required to dispatch a notification');
      err.statusCode = 400;
      throw err;
    }

    // 1. Dispatch through provider adapter
    let deliveryStatus = 'delivered';
    let deliveryError = null;

    try {
      switch (channel) {
        case 'email':
          if (MESSAGING_PROVIDER === 'email_mock' || MESSAGING_PROVIDER === 'console') {
            console.log(`[MessagingService:EMAIL] To User #${userId} | Subject: "${title}" | Body: "${message}"`);
          } else if (MESSAGING_PROVIDER === 'simulate_failure') {
            throw new Error('Simulated email transport connection timeout');
          } else {
            console.log(`[MessagingService:${MESSAGING_PROVIDER}] Fallback to log for email notification.`);
          }
          break;

        case 'whatsapp':
          if (MESSAGING_PROVIDER === 'whatsapp_mock' || MESSAGING_PROVIDER === 'console') {
            console.log(`[MessagingService:WHATSAPP] To User #${userId} | "${title}: ${message}"`);
          } else if (MESSAGING_PROVIDER === 'simulate_failure') {
            throw new Error('Simulated WhatsApp API gateway unreachable');
          } else {
            console.log(`[MessagingService:${MESSAGING_PROVIDER}] Fallback to log for WhatsApp notification.`);
          }
          break;

        case 'in_app':
        default:
          console.log(`[MessagingService:IN_APP] User #${userId}: [${title}] ${message}`);
          break;
      }
    } catch (adapterErr) {
      deliveryStatus = 'transport_failed';
      deliveryError = adapterErr.message;
      console.warn(`[MessagingService] Transport warning for user #${userId}: ${adapterErr.message}`);
    }

    // 2. Persist notification in MariaDB with isolation and metadata
    const recordMetadata = {
      ...metadata,
      type,
      deliveryStatus,
      deliveryError,
      provider: MESSAGING_PROVIDER
    };

    const [result] = await pool.query(
      `INSERT INTO notifications (user_id, channel, title, message, status, metadata, created_at)
       VALUES (?, ?, ?, ?, 'unread', ?, NOW())`,
      [userId, channel, title, message, JSON.stringify(recordMetadata)]
    );

    return {
      notification_id: result.insertId,
      user_id: userId,
      channel,
      type,
      title,
      message,
      status: deliveryStatus,
      error: deliveryError
    };
  },

  /**
   * Fetch paginated notifications for a specific user
   */
  async getUserNotifications(userId, { unreadOnly = false, limit = 20, page = 1 } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    let whereClause = 'WHERE user_id = ?';
    const params = [userId];

    if (unreadOnly) {
      whereClause += " AND status = 'unread'";
    }

    // Count unread
    const [unreadCountRows] = await pool.query(
      "SELECT COUNT(*) AS unread_count FROM notifications WHERE user_id = ? AND status = 'unread'",
      [userId]
    );
    const unreadCount = unreadCountRows[0].unread_count;

    // Count total matching
    const [totalRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM notifications ${whereClause}`,
      params
    );
    const total = totalRows[0].total;

    // Fetch notifications
    const [items] = await pool.query(
      `SELECT id, user_id, channel, title, message, status, metadata, read_at, created_at
       FROM notifications
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    return {
      notifications: items.map(n => {
        const parsedMeta = typeof n.metadata === 'string' ? JSON.parse(n.metadata) : (n.metadata || {});
        return {
          ...n,
          is_read: n.status === 'read',
          type: parsedMeta.type || 'SYSTEM_ALERT',
          metadata: parsedMeta
        };
      }),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        total_pages: Math.ceil(total / limitNum) || 1
      },
      unread_count: unreadCount
    };
  },

  /**
   * Mark a notification as read (with strict tenant isolation)
   */
  async markAsRead(notificationId, userId) {
    const [result] = await pool.query(
      `UPDATE notifications 
       SET status = 'read', read_at = NOW() 
       WHERE id = ? AND user_id = ?`,
      [notificationId, userId]
    );

    if (result.affectedRows === 0) {
      const err = new Error('Notification not found or access denied');
      err.statusCode = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    return { success: true, notification_id: notificationId };
  },

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId) {
    const [result] = await pool.query(
      `UPDATE notifications 
       SET status = 'read', read_at = NOW() 
       WHERE user_id = ? AND status = 'unread'`,
      [userId]
    );

    return { success: true, updated_count: result.affectedRows };
  }
};
