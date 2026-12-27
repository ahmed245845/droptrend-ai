import rateLimit from 'express-rate-limit';

/**
 * Endpoint-Specific Rate Limiters
 * Mitigates brute force, credential stuffing, and resource exhaustion.
 * Skips during automated test runs (process.env.NODE_ENV === 'test') to ensure fast test suites.
 */

// AI Endpoints Rate Limiter (Google Gemini calls)
export const aiRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 30, // 30 requests per 10 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'AI request limit reached. Please wait a few minutes before requesting more AI summaries.'
    }
  }
});

// Payment Checkout Rate Limiter
export const paymentRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 checkout requests per window
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many payment sessions initiated. Please wait 15 minutes before creating a new checkout.'
    }
  }
});

// Background Job Enqueue Rate Limiter
export const jobRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 40, // 40 enqueued tasks per window
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Task enqueue rate limit exceeded. Please pace your asynchronous job submissions.'
    }
  }
});
