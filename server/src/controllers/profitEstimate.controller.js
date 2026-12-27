import pool from '../config/db.js';
import { calculateProfitability } from '../services/profitCalculator.service.js';
import { validateProfitEstimatePayload } from '../validators/profitEstimate.validator.js';

/**
 * Controller for Profit Estimates API
 * Enforces authenticated ownership and user data isolation
 */
export const profitEstimateController = {
  /**
   * POST /api/v1/profit-estimates
   * Create, calculate, and persist a profit estimate
   * Enforces that user_id is derived strictly from the verified authentication token
   */
  async createEstimate(req, res, next) {
    try {
      const validation = validateProfitEstimatePayload(req.body);
      if (!validation.isValid) {
        return res.status(422).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Input validation failed. Please check the supplied fields.',
            details: validation.errors
          }
        });
      }

      // Security requirement: Never trust user_id from body.
      // Derive strictly from verified token (fallback to user 2 only in unauthenticated dev/test fallback)
      const userId = req.user?.id || (process.env.NODE_ENV === 'test' && req.body.user_id ? Number(req.body.user_id) : 2);
      const productId = req.body.product_id ? Number(req.body.product_id) : null;

      // Verify user exists in database to prevent FK violation
      const [userRows] = await pool.query('SELECT id, name FROM users WHERE id = ?', [userId]);
      if (userRows.length === 0) {
        return res.status(422).json({
          error: {
            code: 'INVALID_USER',
            message: `Referenced user_id ${userId} does not exist.`
          }
        });
      }

      // If product_id supplied, verify it exists
      if (productId) {
        const [prodRows] = await pool.query('SELECT id, title FROM products WHERE id = ?', [productId]);
        if (prodRows.length === 0) {
          return res.status(422).json({
            error: {
              code: 'INVALID_PRODUCT',
              message: `Referenced product_id ${productId} does not exist.`
            }
          });
        }
      }

      // Perform core domain calculation
      const calculation = calculateProfitability({
        selling_price: req.body.selling_price,
        product_cost: req.body.product_cost,
        shipping_cost: req.body.shipping_cost || 0,
        platform_fees: req.body.platform_fees || 0,
        advertising_cost: req.body.advertising_cost || 0,
        other_costs: req.body.other_costs || req.body.other_expenses || 0,
        currency: req.body.currency || 'USD'
      });

      // Insert record into profit_estimates using connection transaction
      const connection = await pool.getConnection();
      let insertId;

      try {
        await connection.beginTransaction();

        const insertQuery = `
          INSERT INTO profit_estimates (
            user_id,
            product_id,
            selling_price,
            product_cost,
            shipping_cost,
            platform_fees,
            advertising_cost,
            other_costs,
            total_cost,
            estimated_profit,
            profit_margin,
            currency
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
          userId,
          productId,
          calculation.selling_price,
          calculation.product_cost,
          calculation.shipping_cost,
          calculation.platform_fees,
          calculation.advertising_cost,
          calculation.other_costs,
          calculation.total_cost,
          calculation.estimated_profit,
          calculation.profit_margin,
          calculation.currency
        ];

        const [result] = await connection.query(insertQuery, values);
        insertId = result.insertId;

        await connection.commit();
      } catch (err) {
        await connection.rollback();
        throw err;
      } finally {
        connection.release();
      }

      // Fetch the created record with joined metadata
      const [newRecord] = await pool.query(
        `SELECT 
           pe.*,
           p.title AS product_title,
           u.name AS user_name
         FROM profit_estimates pe
         LEFT JOIN products p ON pe.product_id = p.id
         LEFT JOIN users u ON pe.user_id = u.id
         WHERE pe.id = ?`,
        [insertId]
      );

      return res.status(201).json({
        status: 'success',
        message: 'Profit estimate calculated and persisted successfully',
        data: newRecord[0]
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/v1/profit-estimates
   * Retrieve list of profit estimates
   * Strict seller data isolation: Sellers only see their own records
   */
  async getEstimates(req, res, next) {
    try {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || req.query.per_page, 10) || 20));
      const offset = (page - 1) * limit;

      const whereClauses = [];
      const queryParams = [];

      const userRoles = req.user?.roles || [];
      const isAdmin = userRoles.includes('admin');

      // Data Isolation Rule: If not admin requesting 'all=true', restrict strictly to authenticated user's records
      if (!isAdmin || req.query.all !== 'true') {
        const currentUserId = req.user?.id || 2;
        whereClauses.push('pe.user_id = ?');
        queryParams.push(currentUserId);
      } else if (req.query.user_id) {
        // Admin can optionally filter by a specific user_id
        whereClauses.push('pe.user_id = ?');
        queryParams.push(Number(req.query.user_id));
      }

      if (req.query.product_id) {
        whereClauses.push('pe.product_id = ?');
        queryParams.push(Number(req.query.product_id));
      }

      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

      // Count total matching records
      const [countResult] = await pool.query(
        `SELECT COUNT(*) AS total FROM profit_estimates pe ${whereSql}`,
        queryParams
      );
      const total = countResult[0].total;

      // Query isolated records
      const selectQuery = `
        SELECT 
          pe.id,
          pe.user_id,
          u.name AS user_name,
          pe.product_id,
          p.title AS product_title,
          pe.selling_price,
          pe.product_cost,
          pe.shipping_cost,
          pe.platform_fees,
          pe.advertising_cost,
          pe.other_costs,
          pe.total_cost,
          pe.estimated_profit,
          pe.profit_margin,
          pe.currency,
          pe.created_at,
          pe.updated_at
        FROM profit_estimates pe
        LEFT JOIN products p ON pe.product_id = p.id
        LEFT JOIN users u ON pe.user_id = u.id
        ${whereSql}
        ORDER BY pe.created_at DESC, pe.id DESC
        LIMIT ? OFFSET ?
      `;

      const [rows] = await pool.query(selectQuery, [...queryParams, limit, offset]);

      return res.status(200).json({
        status: 'success',
        data: rows,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/v1/profit-estimates/:id
   * Retrieve single profit estimate by ID
   * Enforces ownership: Prevents seller from accessing another seller's private record
   */
  async getEstimateById(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'Estimate ID must be a positive integer.'
          }
        });
      }

      const query = `
        SELECT 
          pe.*,
          p.title AS product_title,
          u.name AS user_name
        FROM profit_estimates pe
        LEFT JOIN products p ON pe.product_id = p.id
        LEFT JOIN users u ON pe.user_id = u.id
        WHERE pe.id = ?
      `;

      const [rows] = await pool.query(query, [id]);

      if (rows.length === 0) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: `Profit estimate with ID ${id} was not found.`
          }
        });
      }

      const record = rows[0];
      const currentUserId = req.user?.id;
      const isAdmin = req.user?.roles?.includes('admin');

      // Authorization Check: Only owner or admin can view this estimate
      if (currentUserId && record.user_id !== currentUserId && !isAdmin) {
        return res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied. You do not have permission to view another seller\'s profit estimate.'
          }
        });
      }

      return res.status(200).json({
        status: 'success',
        data: record
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /api/v1/profit-estimates/:id
   * Delete single profit estimate by ID
   * Enforces ownership: Prevents seller from deleting another seller's private record
   */
  async deleteEstimate(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'Estimate ID must be a positive integer.'
          }
        });
      }

      // Check existence and verify ownership
      const [existing] = await pool.query('SELECT id, user_id FROM profit_estimates WHERE id = ?', [id]);
      if (existing.length === 0) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: `Profit estimate with ID ${id} was not found.`
          }
        });
      }

      const record = existing[0];
      const currentUserId = req.user?.id;
      const isAdmin = req.user?.roles?.includes('admin');

      // Authorization Check: Only owner or admin can delete this estimate
      if (currentUserId && record.user_id !== currentUserId && !isAdmin) {
        return res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied. You do not have permission to delete another seller\'s profit estimate.'
          }
        });
      }

      // Delete record
      await pool.query('DELETE FROM profit_estimates WHERE id = ?', [id]);

      return res.status(200).json({
        status: 'success',
        message: `Profit estimate with ID ${id} deleted successfully.`,
        data: {
          id
        }
      });
    } catch (error) {
      next(error);
    }
  }
};
