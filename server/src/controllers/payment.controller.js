import { paymentService } from '../services/payment.service.js';
import { validateCheckoutPayload } from '../validators/payment.validator.js';

export const paymentController = {
  /**
   * GET /api/v1/payments/plans
   * Retrieve active subscription plans
   */
  async getPlans(req, res, next) {
    try {
      const plans = await paymentService.getPlans();
      return res.status(200).json({
        success: true,
        data: plans
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/payments/checkout
   * Generate a sandbox checkout session
   */
  async createCheckout(req, res, next) {
    try {
      const userId = req.user.id;
      const validation = validateCheckoutPayload(req.body);

      if (!validation.isValid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Checkout validation failed.',
            details: validation.errors
          }
        });
      }

      const { plan_code, success_url, cancel_url } = validation.clean;

      const session = await paymentService.createCheckoutSession({
        userId,
        planCode: plan_code,
        successUrl: success_url,
        cancelUrl: cancel_url
      });

      return res.status(200).json({
        success: true,
        data: session
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/payments/webhook
   * Process incoming webhook event with HMAC SHA-256 signature verification
   */
  async handleWebhook(req, res, next) {
    try {
      if (process.env.NODE_ENV === 'production' && (!process.env.PAYMENT_WEBHOOK_SECRET || process.env.PAYMENT_WEBHOOK_SECRET.trim() === '')) {
        return res.status(503).json({
          error: {
            code: 'WEBHOOK_NOT_CONFIGURED',
            message: 'Payment webhook verification is not configured on this server.'
          }
        });
      }

      const signature = req.headers['x-webhook-signature'] || req.headers['stripe-signature'];
      if (!signature) {
        return res.status(401).json({
          error: {
            code: 'MISSING_SIGNATURE',
            message: 'Webhook request missing HMAC signature header.'
          }
        });
      }

      // Check signature against request body
      const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      const isValid = paymentService.verifyWebhookSignature(rawBody, signature);

      if (!isValid) {
        return res.status(401).json({
          error: {
            code: 'INVALID_SIGNATURE',
            message: 'HMAC signature verification failed. Untrusted webhook sender.'
          }
        });
      }

      const event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const result = await paymentService.processWebhookEvent(event);

      return res.status(200).json({
        received: true,
        ...result
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/payments/subscription
   * Get active subscription details for authenticated user
   */
  async getUserSubscription(req, res, next) {
    try {
      const userId = req.user.id;
      const subscription = await paymentService.getUserSubscription(userId);

      return res.status(200).json({
        success: true,
        data: subscription
      });
    } catch (err) {
      next(err);
    }
  }
};

