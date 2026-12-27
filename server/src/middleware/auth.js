import pool from '../config/db.js';
import { verifyToken, getTokenHash } from '../utils/token.js';

/**
 * Authentication Middleware
 * Validates JWT access token from Bearer header or HttpOnly cookie
 */
export async function authenticateToken(req, res, next) {
  try {
    let token = null;

    // 1. Check Authorization Header (Bearer <token>)
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else if (req.cookies && req.cookies.access_token) {
      // 2. Check HttpOnly Cookie fallback
      token = req.cookies.access_token;
    }

    if (!token) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required. No access token provided.'
        }
      });
    }

    // 3. Verify JWT signature & expiration
    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          error: {
            code: 'TOKEN_EXPIRED',
            message: 'Authentication token has expired. Please log in again.'
          }
        });
      }
      return res.status(401).json({
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid authentication token.'
        }
      });
    }

    // 4. Check for Token Revocation in MariaDB
    const tokenHash = getTokenHash(token);
    const [revokedRows] = await pool.query(
      'SELECT id FROM revoked_tokens WHERE token_signature = ? LIMIT 1',
      [tokenHash]
    );

    if (revokedRows.length > 0) {
      return res.status(401).json({
        error: {
          code: 'TOKEN_REVOKED',
          message: 'Token has been revoked. Please log in again.'
        }
      });
    }

    // 5. Check User Account Status in MariaDB
    const [userRows] = await pool.query(
      'SELECT id, status FROM users WHERE id = ? LIMIT 1',
      [decoded.id]
    );

    if (userRows.length === 0) {
      return res.status(401).json({
        error: {
          code: 'USER_NOT_FOUND',
          message: 'The account associated with this token no longer exists.'
        }
      });
    }

    if (userRows[0].status === 'suspended') {
      return res.status(403).json({
        error: {
          code: 'ACCOUNT_SUSPENDED',
          message: 'Your account has been suspended by an administrator. Please contact support.'
        }
      });
    }

    // 6. Attach authenticated user details to request
    req.user = decoded;
    req.userStatus = userRows[0].status;
    req.token = token;
    req.tokenHash = tokenHash;

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Optional Authentication Middleware
 * If token is present and valid, attaches user; otherwise gracefully proceeds without error
 */
export async function optionalAuthenticateToken(req, res, next) {
  try {
    let token = null;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else if (req.cookies && req.cookies.access_token) {
      token = req.cookies.access_token;
    }

    if (!token) {
      req.user = null;
      return next();
    }

    try {
      const decoded = verifyToken(token);
      const tokenHash = getTokenHash(token);
      const [revokedRows] = await pool.query(
        'SELECT id FROM revoked_tokens WHERE token_signature = ? LIMIT 1',
        [tokenHash]
      );

      if (revokedRows.length === 0) {
        const [userRows] = await pool.query(
          'SELECT id, status FROM users WHERE id = ? LIMIT 1',
          [decoded.id]
        );
        if (userRows.length > 0 && userRows[0].status !== 'suspended') {
          req.user = decoded;
          req.token = token;
          req.tokenHash = tokenHash;
        } else {
          req.user = null;
        }
      } else {
        req.user = null;
      }
    } catch {
      req.user = null;
    }

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Authorization Middleware Factory
 * Checks if authenticated user has any of the required roles
 * @param  {...string} allowedRoles 
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.roles) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required.'
        }
      });
    }

    const userRoles = Array.isArray(req.user.roles) ? req.user.roles : [req.user.roles];
    const hasRole = userRoles.some(r => allowedRoles.includes(r));

    if (!hasRole) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: `Access denied. Requires one of the following roles: [${allowedRoles.join(', ')}].`
        }
      });
    }

    next();
  };
}

