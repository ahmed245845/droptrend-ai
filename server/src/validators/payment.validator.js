/**
 * DropTrend AI — Payment & Checkout Request Validator
 */

const SUPPORTED_PLANS = ['starter', 'pro_seller', 'enterprise_brand'];
const SAFE_URL_PROTOCOL_REGEX = /^https?:\/\//i;

/**
 * Validates checkout session creation payload
 * Enforces plan allowlist and URL scheme validation to mitigate Open Redirect & SSRF.
 * @param {Object} body 
 * @returns {{ isValid: boolean, errors: Object, clean: Object }}
 */
export function validateCheckoutPayload(body = {}) {
  const errors = {};
  const clean = {};

  // 1. plan_code
  if (!body.plan_code || typeof body.plan_code !== 'string' || body.plan_code.trim() === '') {
    errors.plan_code = 'plan_code is required (e.g. pro_seller, enterprise_brand).';
  } else if (!SUPPORTED_PLANS.includes(body.plan_code.trim().toLowerCase())) {
    errors.plan_code = `Invalid plan_code '${body.plan_code}'. Allowed plans: [${SUPPORTED_PLANS.join(', ')}].`;
  } else {
    clean.plan_code = body.plan_code.trim().toLowerCase();
  }

  // Helper to validate return URLs
  const validateReturnUrl = (field, label) => {
    if (body[field] !== undefined && body[field] !== null && body[field] !== '') {
      if (typeof body[field] !== 'string') {
        errors[field] = `${label} must be a string URL.`;
      } else {
        const val = body[field].trim();
        // Allow safe relative paths (e.g. /dashboard) or http/https URLs
        if (val.startsWith('/')) {
          clean[field] = val;
        } else if (SAFE_URL_PROTOCOL_REGEX.test(val)) {
          try {
            new URL(val);
            clean[field] = val;
          } catch {
            errors[field] = `${label} must be a valid URL.`;
          }
        } else {
          errors[field] = `${label} must use http:// or https:// protocol (or a relative path).`;
        }
      }
    } else {
      clean[field] = null;
    }
  };

  validateReturnUrl('success_url', 'success_url');
  validateReturnUrl('cancel_url', 'cancel_url');

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    clean
  };
}
