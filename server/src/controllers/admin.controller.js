import pool from '../config/db.js';

/**
 * Controller for Administrative Governance & System Telemetry
 * Requires verified 'admin' role on all actions.
 */
export const adminController = {
  /**
   * GET /api/v1/admin/overview
   * Platform-wide aggregated governance KPIs and catalog distribution metrics
   */
  async getOverview(req, res, next) {
    try {
      // 1. User metrics
      const [userStats] = await pool.query(`
        SELECT 
          COUNT(*) AS total_users,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_users,
          SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) AS suspended_users,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_users
        FROM users
      `);

      // 2. Catalog & Supplier metrics
      const [productStats] = await pool.query('SELECT COUNT(*) AS total_products FROM products');
      const [supplierStats] = await pool.query('SELECT COUNT(*) AS total_suppliers FROM suppliers');
      const [estimateStats] = await pool.query('SELECT COUNT(*) AS total_estimates FROM profit_estimates');
      const [savedStats] = await pool.query('SELECT COUNT(*) AS total_saved_products FROM saved_products');

      // 3. Background Jobs telemetry summary
      const [jobStats] = await pool.query(`
        SELECT 
          COUNT(*) AS total_jobs,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_jobs,
          SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed_jobs,
          SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) AS processing_jobs,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_jobs
        FROM background_jobs
      `);

      // 4. Financial & Subscription governance (strictly succeeded USD transactions)
      const [revenueStats] = await pool.query(`
        SELECT 
          COALESCE(SUM(CASE WHEN status = 'succeeded' AND currency = 'USD' THEN amount ELSE 0 END), 0) AS total_revenue,
          COUNT(*) AS total_transactions,
          SUM(CASE WHEN status = 'succeeded' THEN 1 ELSE 0 END) AS succeeded_count,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count
        FROM payment_transactions
      `);

      const [activeSubs] = await pool.query(
        "SELECT COUNT(*) AS active_subscriptions FROM subscriptions WHERE status = 'active'"
      );

      // 5. Category Distribution for charting
      const [categoryDistribution] = await pool.query(`
        SELECT category, COUNT(*) AS product_count, ROUND(AVG(opportunity_score), 1) AS avg_score
        FROM products
        GROUP BY category
        ORDER BY product_count DESC
      `);

      // 6. Opportunity Score Tier Distribution for charting
      const [scoreTiers] = await pool.query(`
        SELECT 
          SUM(CASE WHEN opportunity_score >= 90 THEN 1 ELSE 0 END) AS tier_a_plus,
          SUM(CASE WHEN opportunity_score >= 80 AND opportunity_score < 90 THEN 1 ELSE 0 END) AS tier_a,
          SUM(CASE WHEN opportunity_score >= 70 AND opportunity_score < 80 THEN 1 ELSE 0 END) AS tier_b,
          SUM(CASE WHEN opportunity_score < 70 THEN 1 ELSE 0 END) AS tier_c
        FROM products
      `);

      return res.status(200).json({
        success: true,
        data: {
          governance_kpis: {
            users: {
              total: Number(userStats[0]?.total_users || 0),
              active: Number(userStats[0]?.active_users || 0),
              suspended: Number(userStats[0]?.suspended_users || 0),
              pending: Number(userStats[0]?.pending_users || 0)
            },
            catalog: {
              total_products: Number(productStats[0]?.total_products || 0),
              total_suppliers: Number(supplierStats[0]?.total_suppliers || 0),
              total_estimates_modeled: Number(estimateStats[0]?.total_estimates || 0),
              total_saved_bookmarks: Number(savedStats[0]?.total_saved_products || 0)
            },
            jobs: {
              total: Number(jobStats[0]?.total_jobs || 0),
              completed: Number(jobStats[0]?.completed_jobs || 0),
              failed: Number(jobStats[0]?.failed_jobs || 0),
              processing: Number(jobStats[0]?.processing_jobs || 0),
              pending: Number(jobStats[0]?.pending_jobs || 0)
            },
            financials: {
              gross_revenue: parseFloat(revenueStats[0]?.total_revenue || 0).toFixed(2),
              currency: 'USD',
              total_transactions: Number(revenueStats[0]?.total_transactions || 0),
              active_subscriptions: Number(activeSubs[0]?.active_subscriptions || 0)
            }
          },
          charts: {
            category_distribution: categoryDistribution,
            score_tier_breakdown: {
              grade_a_plus: Number(scoreTiers[0]?.tier_a_plus || 0),
              grade_a: Number(scoreTiers[0]?.tier_a || 0),
              grade_b: Number(scoreTiers[0]?.tier_b || 0),
              grade_c: Number(scoreTiers[0]?.tier_c || 0)
            }
          }
        }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/admin/users
   * User management directory with status, roles, counts, and filters
   */
  async getUsers(req, res, next) {
    try {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
      const offset = (page - 1) * limit;

      const whereClauses = [];
      const queryParams = [];

      // Keyword search (name or email)
      const searchQuery = req.query.q || req.query.search;
      if (searchQuery && typeof searchQuery === 'string' && searchQuery.trim() !== '') {
        whereClauses.push('(u.name LIKE ? OR u.email LIKE ?)');
        const wild = `%${searchQuery.trim()}%`;
        queryParams.push(wild, wild);
      }

      // Status filter (active, suspended, pending)
      if (req.query.status && typeof req.query.status === 'string' && req.query.status.trim() !== '') {
        whereClauses.push('u.status = ?');
        queryParams.push(req.query.status.trim());
      }

      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

      // Count total matching
      const [countRows] = await pool.query(
        `SELECT COUNT(DISTINCT u.id) AS total FROM users u ${whereSql}`,
        queryParams
      );
      const total = countRows[0]?.total || 0;

      // Select users with roles and portfolio activity
      const selectSql = `
        SELECT 
          u.id,
          u.name,
          u.email,
          u.status,
          u.created_at,
          u.updated_at,
          GROUP_CONCAT(DISTINCT r.name) AS roles_csv,
          COUNT(DISTINCT sp.id) AS saved_products_count,
          COUNT(DISTINCT pe.id) AS profit_estimates_count
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN saved_products sp ON sp.user_id = u.id
        LEFT JOIN profit_estimates pe ON pe.user_id = u.id
        ${whereSql}
        GROUP BY u.id
        ORDER BY u.id ASC
        LIMIT ? OFFSET ?
      `;

      const [rows] = await pool.query(selectSql, [...queryParams, limit, offset]);

      const users = rows.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        status: u.status,
        roles: u.roles_csv ? u.roles_csv.split(',') : ['seller'],
        saved_products_count: Number(u.saved_products_count || 0),
        profit_estimates_count: Number(u.profit_estimates_count || 0),
        created_at: u.created_at,
        updated_at: u.updated_at
      }));

      return res.status(200).json({
        success: true,
        data: users,
        pagination: {
          total,
          page,
          limit,
          total_pages: Math.ceil(total / limit) || 1
        }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * PATCH /api/v1/admin/users/:id/status
   * Update user account status (e.g., active <-> suspended)
   */
  async updateUserStatus(req, res, next) {
    try {
      const targetUserId = Number(req.params.id);
      const { status } = req.body;

      if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'A valid positive integer user ID is required.'
          }
        });
      }

      if (!status || !['active', 'suspended'].includes(status)) {
        return res.status(400).json({
          error: {
            code: 'INVALID_STATUS',
            message: "Status must be either 'active' or 'suspended'."
          }
        });
      }

      // Self-suspension protection
      if (req.user.id === targetUserId) {
        return res.status(400).json({
          error: {
            code: 'SELF_SUSPENSION_PROHIBITED',
            message: 'Administrators cannot suspend their own active account.'
          }
        });
      }

      // Check if target user exists
      const [targetUsers] = await pool.query(
        'SELECT id, name, email, status FROM users WHERE id = ? LIMIT 1',
        [targetUserId]
      );

      if (targetUsers.length === 0) {
        return res.status(404).json({
          error: {
            code: 'USER_NOT_FOUND',
            message: `User #${targetUserId} was not found.`
          }
        });
      }

      const previousStatus = targetUsers[0].status;

      // Update status in MariaDB
      await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, targetUserId]);

      return res.status(200).json({
        success: true,
        message: `User #${targetUserId} (${targetUsers[0].email}) status updated from '${previousStatus}' to '${status}'.`,
        data: {
          user_id: targetUserId,
          previous_status: previousStatus,
          new_status: status
        }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/admin/jobs/telemetry
   * Asynchronous background job queue metrics, retry telemetry, and recent task execution logs
   */
  async getJobTelemetry(req, res, next) {
    try {
      // Summary by status
      const [statusCounts] = await pool.query(`
        SELECT 
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
          SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed,
          SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) AS processing,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
          ROUND(AVG(attempts), 1) AS avg_attempts,
          MAX(attempts) AS max_attempts_observed
        FROM background_jobs
      `);

      // Job distribution by job_type
      const [typeDistribution] = await pool.query(`
        SELECT job_type, COUNT(*) AS count
        FROM background_jobs
        GROUP BY job_type
        ORDER BY count DESC
      `);

      // Recent 15 executed or pending background jobs
      const [recentJobs] = await pool.query(`
        SELECT 
          bj.id,
          bj.user_id,
          u.name AS user_name,
          u.email AS user_email,
          bj.job_type,
          bj.status,
          bj.attempts,
          bj.max_attempts,
          bj.error_message,
          bj.idempotency_key,
          bj.created_at,
          bj.completed_at
        FROM background_jobs bj
        LEFT JOIN users u ON u.id = bj.user_id
        ORDER BY bj.id DESC
        LIMIT 15
      `);

      return res.status(200).json({
        success: true,
        data: {
          summary: {
            total_jobs: Number(statusCounts[0]?.total || 0),
            completed: Number(statusCounts[0]?.completed || 0),
            failed: Number(statusCounts[0]?.failed || 0),
            processing: Number(statusCounts[0]?.processing || 0),
            pending: Number(statusCounts[0]?.pending || 0),
            avg_attempts: parseFloat(statusCounts[0]?.avg_attempts || 0),
            max_attempts: Number(statusCounts[0]?.max_attempts_observed || 0)
          },
          distribution: typeDistribution,
          recent_jobs: recentJobs
        }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/admin/financials
   * Subscription plan adoption and payment transaction governance
   */
  async getFinancials(req, res, next) {
    try {
      // Plan catalog with active subscriber count
      const [planAdoption] = await pool.query(`
        SELECT 
          sp.id,
          sp.name,
          sp.plan_code,
          sp.price,
          sp.currency,
          sp.billing_interval,
          COUNT(s.id) AS active_subscribers
        FROM subscription_plans sp
        LEFT JOIN subscriptions s ON s.plan_id = sp.id AND s.status = 'active'
        WHERE sp.is_active = 1
        GROUP BY sp.id
        ORDER BY sp.price ASC
      `);

      // Transaction totals grouped by currency to prevent arithmetic corruption across differing currencies
      const [currencyTotals] = await pool.query(`
        SELECT 
          currency,
          COALESCE(SUM(CASE WHEN status = 'succeeded' THEN amount ELSE 0 END), 0) AS gross_revenue,
          COUNT(*) AS total_transactions,
          SUM(CASE WHEN status = 'succeeded' THEN 1 ELSE 0 END) AS succeeded_count,
          SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed_count,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count
        FROM payment_transactions
        GROUP BY currency
      `);

      // Platform transaction totals count across all currencies
      const [globalCounts] = await pool.query(`
        SELECT 
          COUNT(*) AS total_transactions,
          SUM(CASE WHEN status = 'succeeded' THEN 1 ELSE 0 END) AS succeeded_count,
          SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed_count,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count
        FROM payment_transactions
      `);

      // Primary USD revenue (or first available currency if USD not present)
      const usdStats = currencyTotals.find(c => c.currency === 'USD') || currencyTotals[0] || {
        currency: 'USD',
        gross_revenue: 0,
        total_transactions: 0,
        succeeded_count: 0,
        failed_count: 0,
        pending_count: 0
      };

      // Calculate MRR strictly from active recurring monthly subscriptions
      const [mrrRows] = await pool.query(`
        SELECT 
          COALESCE(SUM(sp.price), 0) AS mrr
        FROM subscriptions s
        JOIN subscription_plans sp ON sp.id = s.plan_id
        WHERE s.status = 'active' AND sp.billing_interval = 'monthly'
      `);
      const mrr = parseFloat(mrrRows[0]?.mrr || 0).toFixed(2);

      // Recent 15 payment transactions
      const [recentTxns] = await pool.query(`
        SELECT 
          pt.id,
          pt.user_id,
          u.name AS user_name,
          u.email AS user_email,
          pt.amount,
          pt.currency,
          pt.status,
          pt.provider,
          pt.provider_payment_id,
          pt.created_at
        FROM payment_transactions pt
        LEFT JOIN users u ON u.id = pt.user_id
        ORDER BY pt.id DESC
        LIMIT 15
      `);

      return res.status(200).json({
        success: true,
        data: {
          summary: {
            gross_revenue: parseFloat(usdStats.gross_revenue || 0).toFixed(2),
            currency: usdStats.currency || 'USD',
            mrr,
            mrr_currency: 'USD',
            total_transactions: Number(globalCounts[0]?.total_transactions || 0),
            succeeded_count: Number(globalCounts[0]?.succeeded_count || 0),
            failed_count: Number(globalCounts[0]?.failed_count || 0),
            pending_count: Number(globalCounts[0]?.pending_count || 0),
            currency_breakdown: currencyTotals.map(c => ({
              currency: c.currency,
              gross_revenue: parseFloat(c.gross_revenue || 0).toFixed(2),
              succeeded_count: Number(c.succeeded_count || 0)
            }))
          },
          plan_adoption: planAdoption.map(p => ({
            ...p,
            price: parseFloat(p.price).toFixed(2),
            currency: p.currency || 'USD',
            active_subscribers: Number(p.active_subscribers || 0)
          })),
          recent_transactions: recentTxns
        }
      });
    } catch (err) {
      next(err);
    }
  }
};
