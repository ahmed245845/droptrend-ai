import pool from '../config/db.js';

/**
 * Controller for Seller Dashboard & Aggregated Business Intelligence
 */
export const dashboardController = {
  /**
   * GET /api/v1/dashboard/stats
   * Aggregates platform catalog metrics and authenticated seller activity
   */
  async getStats(req, res, next) {
    try {
      const userId = req.user?.id || null;

      // 1. Platform Catalog Metrics (always computed from real database records)
      const [productCountRows] = await pool.query('SELECT COUNT(*) AS total FROM products');
      const [supplierCountRows] = await pool.query('SELECT COUNT(*) AS total FROM suppliers');
      const [categoryCountRows] = await pool.query('SELECT COUNT(DISTINCT category) AS total FROM products');

      const totalDiscoveredProducts = Number(productCountRows[0]?.total || 0);
      const totalSuppliers = Number(supplierCountRows[0]?.total || 0);
      const totalCategories = Number(categoryCountRows[0]?.total || 0);

      // Top Opportunity Products (sample baseline winning items)
      const [topProducts] = await pool.query(`
        SELECT p.id, p.title, p.category, p.base_price, p.currency, p.opportunity_score,
               (SELECT MIN(so.unit_price + so.shipping_cost) FROM supplier_offers so WHERE so.product_id = p.id) AS min_acquisition_cost
        FROM products p
        ORDER BY p.opportunity_score DESC
        LIMIT 4
      `);

      // 2. Seller-Specific Isolated Metrics (if user is logged in)
      let savedCount = 0;
      let totalEstimates = 0;
      let profitableEstimates = 0;
      let lossMakingEstimates = 0;
      let avgProfitMargin = 0;
      let totalEstimatedProfit = 0;
      let recentSaved = [];
      let recentEstimates = [];

      if (userId) {
        // Saved products count for this seller
        const [savedCountRows] = await pool.query(
          'SELECT COUNT(*) AS total FROM saved_products WHERE user_id = ?',
          [userId]
        );
        savedCount = Number(savedCountRows[0]?.total || 0);

        // Profit estimates stats for this seller
        const [estimateStatsRows] = await pool.query(`
          SELECT 
            COUNT(*) AS total,
            SUM(CASE WHEN estimated_profit > 0 THEN 1 ELSE 0 END) AS profitable_count,
            SUM(CASE WHEN estimated_profit <= 0 THEN 1 ELSE 0 END) AS loss_count,
            ROUND(COALESCE(AVG(profit_margin), 0), 2) AS avg_margin,
            ROUND(COALESCE(SUM(estimated_profit), 0), 2) AS total_profit
          FROM profit_estimates
          WHERE user_id = ?
        `, [userId]);

        const stats = estimateStatsRows[0] || {};
        totalEstimates = Number(stats.total || 0);
        profitableEstimates = Number(stats.profitable_count || 0);
        lossMakingEstimates = Number(stats.loss_count || 0);
        avgProfitMargin = parseFloat(stats.avg_margin || 0);
        totalEstimatedProfit = parseFloat(stats.total_profit || 0);

        // Recent Saved Products (last 5)
        const [savedRows] = await pool.query(`
          SELECT sp.id, sp.product_id, sp.notes, sp.saved_at, sp.saved_at AS created_at,
                 p.title, p.category, p.base_price, p.currency, p.opportunity_score,
                 (SELECT MIN(so.unit_price + so.shipping_cost) FROM supplier_offers so WHERE so.product_id = p.id) AS min_acquisition_cost
          FROM saved_products sp
          JOIN products p ON sp.product_id = p.id
          WHERE sp.user_id = ?
          ORDER BY sp.saved_at DESC
          LIMIT 5
        `, [userId]);
        recentSaved = savedRows;

        // Recent Profit Estimates (last 5)
        const [estimateRows] = await pool.query(`
          SELECT pe.id, pe.product_id, pe.selling_price, pe.total_cost, pe.estimated_profit, pe.profit_margin, pe.currency, pe.created_at,
                 p.title AS product_title
          FROM profit_estimates pe
          LEFT JOIN products p ON pe.product_id = p.id
          WHERE pe.user_id = ?
          ORDER BY pe.created_at DESC
          LIMIT 5
        `, [userId]);
        recentEstimates = estimateRows;
      }

      // 3. Build unified chronological recent activity feed
      const activityFeed = [];

      recentSaved.forEach((s) => {
        activityFeed.push({
          id: `saved-${s.id}`,
          type: 'SAVED_PRODUCT',
          title: `Saved "${s.title}" to portfolio`,
          timestamp: s.created_at,
          details: {
            productId: s.product_id,
            category: s.category,
            opportunityScore: s.opportunity_score,
            basePrice: s.base_price,
            minAcquisitionCost: s.min_acquisition_cost
          }
        });
      });

      recentEstimates.forEach((e) => {
        const isProfitable = parseFloat(e.estimated_profit) > 0;
        activityFeed.push({
          id: `calc-${e.id}`,
          type: 'PROFIT_ESTIMATE',
          title: `Calculated estimate for ${e.product_title || 'Custom Sourcing Model'}`,
          timestamp: e.created_at,
          details: {
            estimateId: e.id,
            productId: e.product_id,
            productTitle: e.product_title,
            sellingPrice: e.selling_price,
            totalCost: e.total_cost,
            estimatedProfit: e.estimated_profit,
            profitMargin: e.profit_margin,
            currency: e.currency,
            isProfitable
          }
        });
      });

      // Sort chronological descending
      activityFeed.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      return res.status(200).json({
        success: true,
        data: {
          authenticated: Boolean(userId),
          user: req.user ? {
            id: req.user.id,
            name: req.user.name,
            email: req.user.email,
            roles: req.user.roles
          } : null,
          summary: {
            total_discovered_products: totalDiscoveredProducts,
            saved_products_count: savedCount,
            total_profit_estimates: totalEstimates,
            profitable_estimates: profitableEstimates,
            loss_making_estimates: lossMakingEstimates,
            average_profit_margin: avgProfitMargin,
            total_estimated_profit: totalEstimatedProfit,
            total_suppliers: totalSuppliers,
            total_categories: totalCategories
          },
          top_opportunity_products: topProducts,
          recent_saved: recentSaved,
          recent_estimates: recentEstimates,
          recent_activities: activityFeed.slice(0, 10)
        }
      });
    } catch (error) {
      next(error);
    }
  }
};
