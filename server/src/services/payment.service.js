import crypto from 'crypto';
import pool from '../config/db.js';
import { messagingService } from './messaging.service.js';
import dotenv from 'dotenv';
dotenv.config();

const PAYMENT_PROVIDER = process.env.PAYMENT_PROVIDER || 'stripe_sandbox_mock';
const PAYMENT_WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET || '';

/**
 * Payment and Subscription Service
 * Implements catalog fetching, checkout session creation, webhook HMAC verification,
 * transaction persistence, and active subscription lifecycle.
 */
export const paymentService = {
  /**
   * Fetch all active subscription tiers
   */
  async getPlans() {
    const [plans] = await pool.query(
      'SELECT id, name, plan_code, description, price, currency, billing_interval, features FROM subscription_plans WHERE is_active = 1 ORDER BY price ASC'
    );
    return plans.map(p => ({
      ...p,
      code: p.plan_code,
      interval_type: p.billing_interval,
      features: typeof p.features === 'string' ? JSON.parse(p.features) : p.features
    }));
  },

  /**
   * Create a checkout session (Sandbox / Test Mode)
   */
  async createCheckoutSession({ userId, planCode, successUrl, cancelUrl }) {
    if (!userId || !planCode) {
      const err = new Error('userId and planCode are required');
      err.statusCode = 400;
      throw err;
    }

    const [plans] = await pool.query(
      'SELECT * FROM subscription_plans WHERE (plan_code = ? OR name = ?) AND is_active = 1 LIMIT 1',
      [planCode, planCode]
    );

    if (plans.length === 0) {
      const err = new Error(`Subscription plan '${planCode}' not found`);
      err.statusCode = 404;
      err.code = 'PLAN_NOT_FOUND';
      throw err;
    }

    const plan = plans[0];
    const sessionId = `cs_test_${crypto.randomBytes(16).toString('hex')}`;
    const transactionRef = `txn_${crypto.randomBytes(12).toString('hex')}`;

    // Record initiated transaction
    await pool.query(
      `INSERT INTO payment_transactions (user_id, amount, currency, status, provider, provider_payment_id, metadata, created_at)
       VALUES (?, ?, ?, 'pending', ?, ?, ?, NOW())`,
      [
        userId,
        plan.price,
        plan.currency,
        PAYMENT_PROVIDER,
        sessionId,
        JSON.stringify({ sessionId, planCode: plan.plan_code, transactionRef, successUrl, cancelUrl })
      ]
    );

    return {
      session_id: sessionId,
      transaction_ref: transactionRef,
      checkout_url: `https://checkout.droptrend.mock/session/${sessionId}?plan=${plan.plan_code}`,
      plan: {
        id: plan.id,
        name: plan.name,
        code: plan.plan_code,
        price: plan.price,
        currency: plan.currency
      },
      mode: 'sandbox_test'
    };
  },

  /**
   * Verify HMAC SHA-256 Webhook Signature
   */
  verifyWebhookSignature(payloadString, signatureHeader, secret = process.env.PAYMENT_WEBHOOK_SECRET || PAYMENT_WEBHOOK_SECRET) {
    if (!secret || typeof secret !== 'string' || secret.trim() === '') {
      if (process.env.NODE_ENV === 'production') {
        console.error('[PaymentService] CRITICAL: PAYMENT_WEBHOOK_SECRET is missing in production. Rejecting webhook.');
      } else {
        console.warn('[PaymentService] PAYMENT_WEBHOOK_SECRET is not configured. Rejecting webhook safely.');
      }
      return false;
    }

    if (!signatureHeader || !payloadString) {
      return false;
    }

    try {
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(typeof payloadString === 'string' ? payloadString : JSON.stringify(payloadString))
        .digest('hex');

      // Support raw hex or stripe-like "t=...,v1=..." formats
      let cleanedSignature = signatureHeader;
      if (signatureHeader.includes('v1=')) {
        const parts = signatureHeader.split(',');
        const v1Part = parts.find(p => p.trim().startsWith('v1='));
        if (v1Part) {
          cleanedSignature = v1Part.trim().substring(3);
        }
      }

      const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
      const actualBuffer = Buffer.from(cleanedSignature, 'utf8');

      if (expectedBuffer.length !== actualBuffer.length) {
        return false;
      }

      return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
    } catch {
      return false;
    }
  },

  /**
   * Process Verified Webhook Event
   */
  async processWebhookEvent(event) {
    const { id: eventId, type, data } = event;
    const { user_id, plan_code, amount, currency, session_id } = data || {};

    if (type === 'checkout.session.completed' || type === 'payment.succeeded') {
      // 1. Webhook Idempotency Check: Prevent duplicate event processing
      if (eventId) {
        const [existingByEvent] = await pool.query(
          `SELECT id, status, amount, currency, provider_payment_id 
           FROM payment_transactions 
           WHERE JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.id')) = ? 
              OR JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.event_id')) = ?
           LIMIT 1`,
          [eventId, eventId]
        );
        if (existingByEvent.length > 0) {
          return {
            processed: true,
            duplicate: true,
            event_type: type,
            status: 'already_processed',
            transaction_id: existingByEvent[0].id
          };
        }
      }

      if (session_id) {
        const [existingBySession] = await pool.query(
          `SELECT id, status, amount, currency, provider_payment_id 
           FROM payment_transactions 
           WHERE (provider_payment_id = ? AND status = 'succeeded')
              OR (JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.sessionId')) = ? AND status = 'succeeded')
              OR (JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.data.session_id')) = ? AND status = 'succeeded')
           LIMIT 1`,
          [session_id, session_id, session_id]
        );
        if (existingBySession.length > 0) {
          return {
            processed: true,
            duplicate: true,
            event_type: type,
            status: 'already_processed',
            transaction_id: existingBySession[0].id
          };
        }
      }

      // Find plan
      const [plans] = await pool.query(
        'SELECT * FROM subscription_plans WHERE plan_code = ? LIMIT 1',
        [plan_code || 'pro_seller']
      );

      const plan = plans.length > 0 ? plans[0] : null;
      const planId = plan ? plan.id : 2;

      // Insert successful transaction record
      const paymentRef = `pay_${crypto.randomBytes(12).toString('hex')}`;
      if (user_id) {
        await pool.query(
          `INSERT INTO payment_transactions (user_id, amount, currency, status, provider, provider_payment_id, metadata, created_at)
           VALUES (?, ?, ?, 'succeeded', ?, ?, ?, NOW())`,
          [
            user_id,
            amount || plan?.price || 29.00,
            currency || 'USD',
            PAYMENT_PROVIDER,
            paymentRef,
            JSON.stringify(event)
          ]
        );

        // Upsert user subscription
        const [existingSubs] = await pool.query(
          'SELECT id FROM subscriptions WHERE user_id = ? LIMIT 1',
          [user_id]
        );

        if (existingSubs.length > 0) {
          await pool.query(
            `UPDATE subscriptions 
             SET plan_id = ?, status = 'active', current_period_start = NOW(), current_period_end = DATE_ADD(NOW(), INTERVAL 30 DAY), updated_at = NOW()
             WHERE user_id = ?`,
            [planId, user_id]
          );
        } else {
          await pool.query(
            `INSERT INTO subscriptions (user_id, plan_id, status, provider, provider_subscription_id, current_period_start, current_period_end, created_at, updated_at)
             VALUES (?, ?, 'active', ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY), NOW(), NOW())`,
            [user_id, planId, PAYMENT_PROVIDER, `sub_${crypto.randomBytes(10).toString('hex')}`]
          );
        }

        // Send confirmation notification
        await messagingService.sendNotification({
          userId: user_id,
          channel: 'in_app',
          type: 'SUBSCRIPTION_UPGRADED',
          title: 'Subscription Activated',
          message: `Your account has been upgraded to the ${plan ? plan.name : 'Pro Seller'} plan! Enjoy full access to AI research insights.`,
          metadata: { plan_code: plan?.plan_code, upgraded_at: new Date().toISOString() }
        });
      }

      return { processed: true, duplicate: false, event_type: type, status: 'subscription_activated', payment_ref: paymentRef };
    }

    if (type === 'subscription.cancelled') {
      if (user_id) {
        await pool.query(
          `UPDATE subscriptions SET status = 'canceled', updated_at = NOW() WHERE user_id = ?`,
          [user_id]
        );
      }
      return { processed: true, event_type: type, status: 'subscription_cancelled' };
    }

    return { processed: false, reason: `Unhandled event type: ${type}` };
  },

  /**
   * Retrieve active subscription for a specific user
   */
  async getUserSubscription(userId) {
    const [rows] = await pool.query(
      `SELECT 
         s.id AS subscription_id,
         s.user_id,
         s.status,
         s.current_period_start,
         s.current_period_end,
         sp.id AS plan_id,
         sp.name AS plan_name,
         sp.plan_code,
         sp.price AS plan_price,
         sp.currency,
         sp.features
       FROM subscriptions s
       JOIN subscription_plans sp ON sp.id = s.plan_id
       WHERE s.user_id = ?
       ORDER BY s.id DESC
       LIMIT 1`,
      [userId]
    );

    if (rows.length === 0) {
      // Default to free starter tier if no subscription row exists
      const [starterRows] = await pool.query(
        "SELECT id, name, plan_code, price, currency, features FROM subscription_plans WHERE plan_code = 'starter' LIMIT 1"
      );
      const starter = starterRows[0] || {
        id: 1,
        name: 'Starter Tier',
        plan_code: 'starter',
        price: '0.00',
        currency: 'USD',
        features: '["10 Searches / Day", "5 Saved Products", "Basic Metrics"]'
      };

      return {
        has_active_subscription: false,
        status: 'free_tier',
        plan: {
          ...starter,
          code: starter.plan_code,
          features: typeof starter.features === 'string' ? JSON.parse(starter.features) : starter.features
        }
      };
    }

    const sub = rows[0];
    return {
      has_active_subscription: sub.status === 'active',
      subscription_id: sub.subscription_id,
      status: sub.status,
      current_period_start: sub.current_period_start,
      current_period_end: sub.current_period_end,
      plan: {
        id: sub.plan_id,
        name: sub.plan_name,
        code: sub.plan_code,
        price: sub.plan_price,
        currency: sub.currency,
        features: typeof sub.features === 'string' ? JSON.parse(sub.features) : sub.features
      }
    };
  }
};
