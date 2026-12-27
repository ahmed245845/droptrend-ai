/**
 * DropTrend AI — Profit Estimate Request Validator
 * Validates inputs according to SRS and Week 6 specifications
 */

const VALID_CURRENCY_REGEX = /^[A-Z]{3}$/;

export function validateProfitEstimatePayload(body) {
  const errors = {};

  // 1. Validate Selling Price
  if (body.selling_price === undefined || body.selling_price === null || body.selling_price === '') {
    errors.selling_price = 'Selling price is required.';
  } else {
    const sp = Number(body.selling_price);
    if (isNaN(sp)) {
      errors.selling_price = 'Selling price must be a valid number.';
    } else if (sp <= 0) {
      errors.selling_price = 'Selling price must be greater than zero.';
    } else if (sp > 99999999.99) {
      errors.selling_price = 'Selling price exceeds maximum supported value.';
    }
  }

  // 2. Validate Product Cost
  if (body.product_cost === undefined || body.product_cost === null || body.product_cost === '') {
    errors.product_cost = 'Product cost is required.';
  } else {
    const pc = Number(body.product_cost);
    if (isNaN(pc)) {
      errors.product_cost = 'Product cost must be a valid number.';
    } else if (pc < 0) {
      errors.product_cost = 'Product cost cannot be negative.';
    } else if (pc > 99999999.99) {
      errors.product_cost = 'Product cost exceeds maximum supported value.';
    }
  }

  // 3. Helper to validate optional non-negative cost fields
  const validateOptionalCost = (field, label) => {
    if (body[field] !== undefined && body[field] !== null && body[field] !== '') {
      const val = Number(body[field]);
      if (isNaN(val)) {
        errors[field] = `${label} must be a valid number.`;
      } else if (val < 0) {
        errors[field] = `${label} cannot be negative.`;
      } else if (val > 99999999.99) {
        errors[field] = `${label} exceeds maximum supported value.`;
      }
    }
  };

  validateOptionalCost('shipping_cost', 'Shipping cost');
  validateOptionalCost('platform_fees', 'Platform fees');
  validateOptionalCost('advertising_cost', 'Advertising cost');
  validateOptionalCost('other_costs', 'Other costs');
  validateOptionalCost('other_expenses', 'Other expenses');

  // 4. Validate Currency
  if (body.currency !== undefined && body.currency !== null && body.currency !== '') {
    const curr = String(body.currency).trim().toUpperCase();
    if (!VALID_CURRENCY_REGEX.test(curr)) {
      errors.currency = 'Currency must be a valid 3-letter ISO currency code (e.g. USD, PKR, EUR).';
    }
  }

  // 5. Validate optional IDs
  if (body.user_id !== undefined && body.user_id !== null) {
    const uid = Number(body.user_id);
    if (!Number.isInteger(uid) || uid <= 0) {
      errors.user_id = 'User ID must be a positive integer.';
    }
  }

  if (body.product_id !== undefined && body.product_id !== null && body.product_id !== '') {
    const pid = Number(body.product_id);
    if (!Number.isInteger(pid) || pid <= 0) {
      errors.product_id = 'Product ID must be a positive integer if provided.';
    }
  }

  const isValid = Object.keys(errors).length === 0;

  return {
    isValid,
    errors
  };
}

