/**
 * DropTrend AI — Background Job Request Validator
 */

const SUPPORTED_JOB_TYPES = [
  'ai_batch_analysis',
  'supplier_price_refresh',
  'portfolio_export',
  'simulated_failure_test'
];

/**
 * Validates background job enqueuing request body
 * @param {Object} body 
 * @returns {{ isValid: boolean, errors: Object, clean: Object }}
 */
export function validateJobEnqueuePayload(body = {}) {
  const errors = {};
  const clean = {};

  // 1. job_type
  if (!body.job_type || typeof body.job_type !== 'string' || body.job_type.trim() === '') {
    errors.job_type = 'job_type is required.';
  } else if (!SUPPORTED_JOB_TYPES.includes(body.job_type.trim())) {
    errors.job_type = `Invalid job_type. Allowed types: [${SUPPORTED_JOB_TYPES.join(', ')}].`;
  } else {
    clean.job_type = body.job_type.trim();
  }

  // 2. max_attempts
  if (body.max_attempts !== undefined && body.max_attempts !== null && body.max_attempts !== '') {
    const attempts = Number(body.max_attempts);
    if (!Number.isInteger(attempts) || attempts < 1 || attempts > 10) {
      errors.max_attempts = 'max_attempts must be an integer between 1 and 10.';
    } else {
      clean.max_attempts = attempts;
    }
  } else {
    clean.max_attempts = 3;
  }

  // 3. idempotency_key
  if (body.idempotency_key !== undefined && body.idempotency_key !== null && body.idempotency_key !== '') {
    if (typeof body.idempotency_key !== 'string') {
      errors.idempotency_key = 'idempotency_key must be a string.';
    } else if (body.idempotency_key.length > 128) {
      errors.idempotency_key = 'idempotency_key cannot exceed 128 characters.';
    } else {
      clean.idempotency_key = body.idempotency_key.trim();
    }
  } else {
    clean.idempotency_key = null;
  }

  // 4. payload
  if (body.payload !== undefined && body.payload !== null) {
    if (typeof body.payload !== 'object') {
      errors.payload = 'payload must be a valid JSON object.';
    } else {
      const serialized = JSON.stringify(body.payload);
      if (serialized.length > 50000) {
        errors.payload = 'Job payload size exceeds maximum limit of 50KB.';
      } else {
        clean.payload = body.payload;
      }
    }
  } else {
    clean.payload = {};
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    clean
  };
}
