import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { generateToken, getTokenHash } from '../utils/token.js';
import { validateRegisterPayload, validateLoginPayload } from '../validators/auth.validator.js';

/**
 * Controller for User Authentication & Session Management
 */
export const authController = {
  /**
   * POST /api/v1/auth/register
   * Registers a new user with default 'seller' role
   */
  async register(req, res, next) {
    try {
      const validation = validateRegisterPayload(req.body);
      if (!validation.isValid) {
        return res.status(422).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Registration validation failed.',
            details: validation.errors
          }
        });
      }

      const { name, email, password } = req.body;
      const normalizedEmail = email.trim().toLowerCase();

      // Check for duplicate email
      const [existingUsers] = await pool.query(
        'SELECT id FROM users WHERE email = ? LIMIT 1',
        [normalizedEmail]
      );

      if (existingUsers.length > 0) {
        return res.status(409).json({
          error: {
            code: 'EMAIL_ALREADY_EXISTS',
            message: 'An account with this email address already exists.'
          }
        });
      }

      // Hash password with bcrypt 10 rounds
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(password, saltRounds);

      const connection = await pool.getConnection();
      let newUserId;

      try {
        await connection.beginTransaction();

        // Insert new user
        const insertUserSql = `
          INSERT INTO users (name, email, password_hash, status)
          VALUES (?, ?, ?, 'active')
        `;
        const [userResult] = await connection.query(insertUserSql, [
          name.trim(),
          normalizedEmail,
          passwordHash
        ]);
        newUserId = userResult.insertId;

        // Lookup 'seller' role id (default role for public registration)
        const [roleRows] = await connection.query(
          "SELECT id FROM roles WHERE name = 'seller' LIMIT 1"
        );
        const sellerRoleId = roleRows.length > 0 ? roleRows[0].id : 2;

        // Assign 'seller' role (Ignore any attempts to request 'admin' role)
        await connection.query(
          'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)',
          [newUserId, sellerRoleId]
        );

        await connection.commit();
      } catch (err) {
        await connection.rollback();
        throw err;
      } finally {
        connection.release();
      }

      const safeUser = {
        id: newUserId,
        name: name.trim(),
        email: normalizedEmail,
        status: 'active',
        roles: ['seller']
      };

      // Generate signed JWT token
      const token = generateToken(safeUser);

      // Set HttpOnly cookie for secure browser clients
      res.cookie('access_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      });

      return res.status(201).json({
        status: 'success',
        message: 'User registered successfully',
        data: {
          user: safeUser,
          token
        }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/v1/auth/login
   * Authenticates user credentials and returns signed JWT
   */
  async login(req, res, next) {
    try {
      const validation = validateLoginPayload(req.body);
      if (!validation.isValid) {
        return res.status(422).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Login validation failed.',
            details: validation.errors
          }
        });
      }

      const { email, password } = req.body;
      const normalizedEmail = email.trim().toLowerCase();

      // Query user with joined roles
      const query = `
        SELECT 
          u.id,
          u.name,
          u.email,
          u.password_hash,
          u.status,
          GROUP_CONCAT(r.name) AS roles
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        WHERE u.email = ?
        GROUP BY u.id
        LIMIT 1
      `;

      const [rows] = await pool.query(query, [normalizedEmail]);

      // Generic error response to prevent user enumeration
      if (rows.length === 0) {
        return res.status(401).json({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password.'
          }
        });
      }

      const user = rows[0];

      // Check account status
      if (user.status === 'suspended') {
        return res.status(403).json({
          error: {
            code: 'ACCOUNT_SUSPENDED',
            message: 'Your account has been suspended. Please contact support.'
          }
        });
      }

      // Verify bcrypt password hash
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password.'
          }
        });
      }

      const rolesArray = user.roles ? user.roles.split(',') : ['seller'];

      const safeUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        status: user.status,
        roles: rolesArray
      };

      const token = generateToken(safeUser);

      // Set HttpOnly cookie
      res.cookie('access_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      });

      return res.status(200).json({
        status: 'success',
        message: 'Login successful',
        data: {
          user: safeUser,
          token
        }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/v1/auth/me
   * Returns current authenticated user
   */
  async getMe(req, res, next) {
    try {
      const [rows] = await pool.query(
        `SELECT 
           u.id, u.name, u.email, u.status,
           GROUP_CONCAT(r.name) AS roles
         FROM users u
         LEFT JOIN user_roles ur ON u.id = ur.user_id
         LEFT JOIN roles r ON ur.role_id = r.id
         WHERE u.id = ?
         GROUP BY u.id`,
        [req.user.id]
      );

      if (rows.length === 0) {
        return res.status(404).json({
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User account not found.'
          }
        });
      }

      const user = rows[0];
      const safeUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        status: user.status,
        roles: user.roles ? user.roles.split(',') : ['seller']
      };

      return res.status(200).json({
        status: 'success',
        data: {
          user: safeUser
        }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/v1/auth/logout
   * Logs out user and revokes the active JWT token
   */
  async logout(req, res, next) {
    try {
      const token = req.token;
      const tokenHash = req.tokenHash || (token ? getTokenHash(token) : null);
      const userId = req.user.id;

      // Calculate expiration date from JWT exp claim
      const expiresAt = req.user.exp 
        ? new Date(req.user.exp * 1000) 
        : new Date(Date.now() + 24 * 60 * 60 * 1000);

      // Persist revocation in MariaDB
      if (tokenHash) {
        await pool.query(
          `INSERT INTO revoked_tokens (token_signature, user_id, expires_at)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE expires_at = VALUES(expires_at)`,
          [tokenHash, userId, expiresAt]
        );
      }

      // Clear cookie
      res.clearCookie('access_token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
      });

      return res.status(200).json({
        status: 'success',
        message: 'Logged out successfully. Token has been revoked.'
      });
    } catch (error) {
      next(error);
    }
  }
};

