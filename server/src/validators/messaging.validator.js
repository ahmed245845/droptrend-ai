/**
 * DropTrend AI — Messaging & Notification Request Validator
 */

const ALLOWED_CHANNELS = ['in_app', 'email', 'whatsapp'];

/**
 * Validates dispatching notification payload
 * @param {Object} body 
 * @returns {{ isValid: boolean, errors: Object, clean: Object }}
 */
export function validateNotificationPayload(body = {}) {
  const errors = {};
  const clean = {};

  // 1. Channel
  if (body.channel !== undefined && body.channel !== null && body.channel !== '') {
    const ch = String(body.channel).trim().toLowerCase();
    if (!ALLOWED_CHANNELS.includes(ch)) {
      errors.channel = `Invalid delivery channel. Supported channels: [${ALLOWED_CHANNELS.join(', ')}].`;
    } else {
      clean.channel = ch;
    }
  } else {
    clean.channel = 'in_app';
  }

  // 2. Type
  if (body.type !== undefined && body.type !== null && body.type !== '') {
    if (typeof body.type !== 'string') {
      errors.type = 'Notification type must be a string.';
    } else if (body.type.trim().length > 60) {
      errors.type = 'Notification type cannot exceed 60 characters.';
    } else {
      clean.type = body.type.trim().toUpperCase();
    }
  } else {
    clean.type = 'SYSTEM_ALERT';
  }

  // 3. Title
  if (!body.title || typeof body.title !== 'string' || body.title.trim() === '') {
    errors.title = 'Title is required.';
  } else if (body.title.trim().length > 200) {
    errors.title = 'Title cannot exceed 200 characters.';
  } else {
    clean.title = body.title.trim();
  }

  // 4. Message
  if (!body.message || typeof body.message !== 'string' || body.message.trim() === '') {
    errors.message = 'Message body is required.';
  } else if (body.message.trim().length > 2000) {
    errors.message = 'Message body cannot exceed 2000 characters.';
  } else {
    clean.message = body.message.trim();
  }

  // 5. Metadata
  if (body.metadata !== undefined && body.metadata !== null) {
    if (typeof body.metadata !== 'object') {
      errors.metadata = 'Metadata must be an object.';
    } else {
      const serialized = JSON.stringify(body.metadata);
      if (serialized.length > 10000) {
        errors.metadata = 'Metadata exceeds maximum supported size (10KB).';
      } else {
        clean.metadata = body.metadata;
      }
    }
  } else {
    clean.metadata = {};
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    clean
  };
}
