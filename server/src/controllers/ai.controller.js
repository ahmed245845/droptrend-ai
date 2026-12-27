import pool from '../config/db.js';
import { geminiService } from '../services/gemini.service.js';
import { calculateOpportunityScore } from '../services/opportunityScore.service.js';

export const aiController = {
  /**
   * Helper to fetch full product context (product, metrics, offers)
   */
  async getProductContext(productId) {
    const id = Number(productId);
    if (!Number.isInteger(id) || id <= 0) {
      const err = new Error('Valid integer product_id is required');
      err.statusCode = 400;
      err.code = 'INVALID_PRODUCT_ID';
      throw err;
    }

    const [prods] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (prods.length === 0) {
      const err = new Error(`Product #${id} not found`);
      err.statusCode = 404;
      err.code = 'PRODUCT_NOT_FOUND';
      throw err;
    }

    const [metrics] = await pool.query(
      'SELECT * FROM trend_metrics WHERE product_id = ? ORDER BY measured_at DESC LIMIT 1',
      [id]
    );

    const [offers] = await pool.query(
      'SELECT * FROM supplier_offers WHERE product_id = ?',
      [id]
    );

    return {
      product: prods[0],
      latestMetric: metrics[0] || null,
      offers
    };
  },

  /**
   * POST /api/v1/ai/description
   */
  async generateDescription(req, res, next) {
    try {
      const { product_id } = req.body;
      const { product } = await aiController.getProductContext(product_id);
      const result = await geminiService.generateProductDescription(product);
      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/ai/summary
   */
  async generateSummary(req, res, next) {
    try {
      const { product_id } = req.body;
      const { product, latestMetric, offers } = await aiController.getProductContext(product_id);
      const result = await geminiService.generateResearchSummary(product, latestMetric, offers);
      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/ai/pros-cons
   */
  async generateProsAndCons(req, res, next) {
    try {
      const { product_id } = req.body;
      const { product, latestMetric, offers } = await aiController.getProductContext(product_id);
      const result = await geminiService.generateProsAndCons(product, latestMetric, offers);
      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/ai/recommendations
   */
  async generateRecommendations(req, res, next) {
    try {
      const { product_id } = req.body;
      const { product } = await aiController.getProductContext(product_id);
      const result = await geminiService.generateRecommendations(product);
      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/ai/explain-score
   */
  async explainOpportunityScore(req, res, next) {
    try {
      const { product_id } = req.body;
      const { product, latestMetric, offers } = await aiController.getProductContext(product_id);

      const fastestDays = offers.length > 0
        ? Math.min(...offers.map((o) => o.estimated_days || 7))
        : 7;

      const scoreAnalysis = calculateOpportunityScore({
        search_volume: latestMetric?.search_volume || 50000,
        growth_rate: latestMetric?.growth_rate || 30.0,
        sentiment_score: latestMetric?.sentiment_score || 0.85,
        fastest_delivery_days: fastestDays
      });

      const result = await geminiService.explainOpportunityScore(product, scoreAnalysis);
      return res.status(200).json({
        success: true,
        data: {
          ...result,
          score_analysis: scoreAnalysis
        }
      });
    } catch (err) {
      next(err);
    }
  }
};

