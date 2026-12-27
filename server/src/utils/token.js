import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_DEV_JWT_SECRET = 'droptrend_default_jwt_secret_key_change_me';
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 32 || process.env.JWT_SECRET === DEFAULT_DEV_JWT_SECRET)) {
  throw new Error('CRITICAL SECURITY CONFIGURATION ERROR: A dedicated JWT_SECRET of at least 32 characters must be set in production mode.');
}

const JWT_SECRET = isProduction ? process.env.JWT_SECRET : (process.env.JWT_SECRET || DEFAULT_DEV_JWT_SECRET);
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

/**
 * Generate signed JWT access token
 * @param {Object} user 
 * @param {string|number} [expiresIn]
 * @returns {string} Signed JWT
 */
export function generateToken(user, expiresIn = JWT_EXPIRES_IN) {
  const payload = {
    id: user.id,
    email: user.email,
    name: user.name,
    roles: Array.isArray(user.roles) ? user.roles : (user.roles ? user.roles.split(',') : ['seller'])
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

/**
 * Verify JWT signature and expiration
 * @param {string} token 
 * @returns {Object} Decoded payload
 */
export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

/**
 * Derive deterministic hash/signature of token for revocation checking
 * @param {string} token 
 * @returns {string} SHA-256 hash of token
 */
export function getTokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

