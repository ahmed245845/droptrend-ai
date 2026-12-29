import pool from '../config/db.js';
import { calculateOpportunityScore } from '../services/opportunityScore.service.js';
import { validateProductQueryParams, escapeLikeString } from '../validators/product.validator.js';

export const productController = {
  /**
   * GET /api/v1/products
   * List products with search, category/price filters, sorting, and pagination
   */
  async getProducts(req, res, next) {
    try {
      const validation = validateProductQueryParams(req.query);
      if (!validation.isValid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid catalog query parameters.',
            details: validation.errors
          }
        });
      }

      const { page, limit, search, category, min_price, max_price, min_score, sort } = validation.clean;
      const offset = (page - 1) * limit;

      const whereClauses = [];
      const queryParams = [];

      // 1. Text Search (title and description) with wildcard escaping to mitigate LIKE injection
      if (search) {
        whereClauses.push('(p.title LIKE ? OR p.description LIKE ?)');
        const wildCard = `%${escapeLikeString(search)}%`;
        queryParams.push(wildCard, wildCard);
      }

      // 2. Category Filter
      if (category) {
        whereClauses.push('p.category = ?');
        queryParams.push(category);
      }

      // 3. Price Range Filters
      if (min_price !== undefined) {
        whereClauses.push('p.base_price >= ?');
        queryParams.push(min_price);
      }

      if (max_price !== undefined) {
        whereClauses.push('p.base_price <= ?');
        queryParams.push(max_price);
      }

      // 4. Minimum Opportunity Score Filter (Lab 8)
      if (min_score !== undefined) {
        whereClauses.push('p.opportunity_score >= ?');
        queryParams.push(min_score);
      }

      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

      // 5. Sorting Options (Sanitized via allowlist)
      let orderSql = 'ORDER BY p.opportunity_score DESC, p.id DESC';
      if (sort === 'price_asc') {
        orderSql = 'ORDER BY p.base_price ASC';
      } else if (sort === 'price_desc') {
        orderSql = 'ORDER BY p.base_price DESC';
      } else if (sort === 'score_desc') {
        orderSql = 'ORDER BY p.opportunity_score DESC';
      } else if (sort === 'growth_desc') {
        orderSql = 'ORDER BY tm.growth_rate DESC, p.opportunity_score DESC';
      } else if (sort === 'title_asc') {
        orderSql = 'ORDER BY p.title ASC';
      } else if (sort === 'newest') {
        orderSql = 'ORDER BY p.created_at DESC';
      }

      // Total count query
      const [countResult] = await pool.query(
        `SELECT COUNT(*) AS total FROM products p ${whereSql}`,
        queryParams
      );
      const total = countResult[0].total;

      // Select products with aggregated metrics (ONLY_FULL_GROUP_BY compatible for TiDB/MySQL 8+)
      const selectSql = `
        SELECT 
          p.id,
          p.title,
          p.description,
          p.category,
          p.base_price,
          p.currency,
          p.opportunity_score,
          p.created_at,
          tm.search_volume,
          tm.growth_rate,
          tm.sentiment_score,
          COALESCE(so.supplier_offers_count, 0) AS supplier_offers_count,
          so.min_acquisition_cost
        FROM products p
        LEFT JOIN (
          SELECT
            product_id,
            MAX(search_volume) AS search_volume,
            MAX(growth_rate) AS growth_rate,
            MAX(sentiment_score) AS sentiment_score
          FROM trend_metrics
          GROUP BY product_id
        ) tm ON tm.product_id = p.id
        LEFT JOIN (
          SELECT
            product_id,
            COUNT(*) AS supplier_offers_count,
            MIN(unit_price + shipping_cost) AS min_acquisition_cost
          FROM supplier_offers
          GROUP BY product_id
        ) so ON so.product_id = p.id
        ${whereSql}
        ${orderSql}
        LIMIT ? OFFSET ?
      `;

      const [rows] = await pool.query(selectSql, [...queryParams, limit, offset]);

      // Retrieve distinct categories for filter sidebar
      const [catRows] = await pool.query('SELECT DISTINCT category FROM products ORDER BY category ASC');
      const categories = catRows.map(c => c.category);

      return res.status(200).json({
        status: 'success',
        data: rows,
        categories,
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
   * GET /api/v1/products/search
   * Quick search endpoint
   */
  async searchProducts(req, res, next) {
    req.query.q = req.query.q || req.query.search || '';
    return productController.getProducts(req, res, next);
  },

  /**
   * GET /api/v1/products/:id
   * Retrieve full product details including trend telemetry and sources
   */
  async getProductById(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'Product ID must be a positive integer.'
          }
        });
      }

      // Query product
      const [prodRows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
      if (prodRows.length === 0) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: `Product with ID ${id} was not found.`
          }
        });
      }
      const product = prodRows[0];

      // Query sources
      const [sources] = await pool.query(
        'SELECT id, provider, external_id, source_url, fetched_at FROM product_sources WHERE product_id = ?',
        [id]
      );

      // Query trend metrics
      const [trends] = await pool.query(
        'SELECT id, search_volume, growth_rate, sentiment_score, measured_at FROM trend_metrics WHERE product_id = ? ORDER BY measured_at DESC',
        [id]
      );
      const latestTrend = trends[0] || null;

      // Query supplier offers summary
      const [offerStats] = await pool.query(
        `SELECT 
           COUNT(*) AS total_offers,
           MIN(unit_price) AS lowest_unit_price,
           MIN(unit_price + shipping_cost) AS lowest_acquisition_cost,
           MIN(estimated_days) AS fastest_days
         FROM supplier_offers
         WHERE product_id = ?`,
        [id]
      );

      // Compute detailed opportunity score breakdown
      const opportunityAnalysis = calculateOpportunityScore({
        searchVolume: latestTrend?.search_volume || 0,
        growthRate: latestTrend?.growth_rate || 0,
        sentimentScore: latestTrend?.sentiment_score || 0.5,
        supplierOfferCount: offerStats[0]?.total_offers || 0,
        minDeliveryDays: offerStats[0]?.fastest_days || 7
      });

      return res.status(200).json({
        status: 'success',
        data: {
          ...product,
          sources,
          trends,
          latest_trend: latestTrend,
          supplier_summary: offerStats[0],
          opportunity_analysis: opportunityAnalysis
        }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/v1/products/:id/trends
   * Retrieve historical trend metrics for a product
   */
  async getProductTrends(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'Product ID must be a positive integer.'
          }
        });
      }

      // Check product existence
      const [prodCheck] = await pool.query('SELECT id, title FROM products WHERE id = ?', [id]);
      if (prodCheck.length === 0) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: `Product with ID ${id} was not found.`
          }
        });
      }

      const [trends] = await pool.query(
        `SELECT id, search_volume, growth_rate, sentiment_score, measured_at 
         FROM trend_metrics 
         WHERE product_id = ? 
         ORDER BY measured_at ASC`,
        [id]
      );

      return res.status(200).json({
        status: 'success',
        product: prodCheck[0],
        data: trends
      });
    } catch (error) {
      next(error);
    }
  }
};

