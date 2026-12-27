/**
 * DropTrend AI — Authentication Request Validator
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegisterPayload(body) {
  const errors = {};

  // Name
  if (!body.name || typeof body.name !== 'string' || body.name.trim().length === 0) {
    errors.name = 'Full name is required.';
  } else if (body.name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  } else if (body.name.trim().length > 100) {
    errors.name = 'Full name must not exceed 100 characters.';
  }

  // Email
  if (!body.email || typeof body.email !== 'string' || body.email.trim().length === 0) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(body.email.trim())) {
    errors.email = 'Please provide a valid email address.';
  } else if (body.email.trim().length > 191) {
    errors.email = 'Email address must not exceed 191 characters.';
  }

  // Password
  if (!body.password || typeof body.password !== 'string') {
    errors.password = 'Password is required.';
  } else if (body.password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  } else if (body.password.length > 128) {
    errors.password = 'Password must not exceed 128 characters.';
  } else if (!/[A-Za-z]/.test(body.password) || !/[0-9]/.test(body.password)) {
    errors.password = 'Password must contain at least one letter and one number.';
  }

  // Password Confirmation
  const confirmation = body.password_confirmation || body.confirm_password;
  if (!confirmation) {
    errors.password_confirmation = 'Password confirmation is required.';
  } else if (confirmation !== body.password) {
    errors.password_confirmation = 'Passwords do not match.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

export function validateLoginPayload(body) {
  const errors = {};

  if (!body.email || typeof body.email !== 'string' || body.email.trim().length === 0) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(body.email.trim())) {
    errors.email = 'Please provide a valid email address.';
  } else if (body.email.trim().length > 191) {
    errors.email = 'Email address must not exceed 191 characters.';
  }

  if (!body.password || typeof body.password !== 'string') {
    errors.password = 'Password is required.';
  } else if (body.password.length > 128) {
    errors.password = 'Password must not exceed 128 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

