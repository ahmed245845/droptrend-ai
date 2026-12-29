import pool from '../config/db.js';

export const savedProductController = {
  /**
   * POST /api/v1/saved-products
   * Save/Bookmark a product to the authenticated user's portfolio
   */
  async saveProduct(req, res, next) {
    try {
      const userId = req.user.id;
      const productId = Number(req.body.product_id);
      const notes = req.body.notes ? String(req.body.notes).trim() : null;

      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_PRODUCT_ID',
            message: 'A valid positive integer product_id is required.'
          }
        });
      }

      // Check product existence
      const [prodCheck] = await pool.query('SELECT id, title FROM products WHERE id = ?', [productId]);
      if (prodCheck.length === 0) {
        return res.status(404).json({
          error: {
            code: 'PRODUCT_NOT_FOUND',
            message: `Product with ID ${productId} does not exist.`
          }
        });
      }

      // Check for duplicate bookmark for this user
      const [existing] = await pool.query(
        'SELECT id FROM saved_products WHERE user_id = ? AND product_id = ?',
        [userId, productId]
      );

      if (existing.length > 0) {
        return res.status(409).json({
          error: {
            code: 'DUPLICATE_SAVE',
            message: 'You have already bookmarked this product in your saved research.'
          }
        });
      }

      // Insert bookmark
      const [result] = await pool.query(
        'INSERT INTO saved_products (user_id, product_id, notes) VALUES (?, ?, ?)',
        [userId, productId, notes]
      );

      // Fetch saved record with product details
      const [newBookmark] = await pool.query(
        `SELECT 
           sp.id,
           sp.user_id,
           sp.product_id,
           p.title AS product_title,
           p.category,
           p.base_price,
           p.currency,
           p.opportunity_score,
           sp.notes,
           sp.saved_at
         FROM saved_products sp
         JOIN products p ON p.id = sp.product_id
         WHERE sp.id = ?`,
        [result.insertId]
      );

      return res.status(201).json({
        status: 'success',
        message: 'Product successfully saved to your research portfolio',
        data: newBookmark[0]
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/v1/saved-products
   * Retrieve all saved products belonging to the authenticated user
   */
  async getSavedProducts(req, res, next) {
    try {
      const userId = req.user.id;

      const query = `
        SELECT 
          sp.id,
          sp.user_id,
          sp.product_id,
          p.title,
          p.description,
          p.category,
          p.base_price,
          p.currency,
          p.opportunity_score,
          sp.notes,
          sp.saved_at,
          tm.search_volume,
          tm.growth_rate,
          tm.sentiment_score,
          COALESCE(so.supplier_offers_count, 0) AS supplier_offers_count,
          so.min_acquisition_cost
        FROM saved_products sp
        JOIN products p ON p.id = sp.product_id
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
        WHERE sp.user_id = ?
        ORDER BY sp.saved_at DESC
      `;

      const [rows] = await pool.query(query, [userId]);

      return res.status(200).json({
        status: 'success',
        total: rows.length,
        data: rows
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /api/v1/saved-products/:id
   * Remove a saved product bookmark with ownership check
   */
  async deleteSavedProduct(req, res, next) {
    try {
      const userId = req.user.id;
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'Saved product ID must be a positive integer.'
          }
        });
      }

      // Check existence and verify ownership
      const [existing] = await pool.query(
        'SELECT id, user_id FROM saved_products WHERE id = ?',
        [id]
      );

      if (existing.length === 0) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: `Saved product record with ID ${id} was not found.`
          }
        });
      }

      const bookmark = existing[0];
      const isAdmin = req.user.roles && req.user.roles.includes('admin');

      // Ownership enforcement
      if (bookmark.user_id !== userId && !isAdmin) {
        return res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied. You cannot remove another user\'s bookmarked product.'
          }
        });
      }

      await pool.query('DELETE FROM saved_products WHERE id = ?', [id]);

      return res.status(200).json({
        status: 'success',
        message: 'Saved product successfully removed',
        data: { id }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/v1/saved-products/batch
   * Batch save/bookmark multiple products for authenticated seller
   */
  async batchSave(req, res, next) {
    try {
      const userId = req.user.id;
      const { product_ids, notes } = req.body;

      if (!Array.isArray(product_ids) || product_ids.length === 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_INPUT',
            message: 'product_ids must be a non-empty array of integer IDs.'
          }
        });
      }

      if (product_ids.length > 100) {
        return res.status(400).json({
          error: {
            code: 'BATCH_LIMIT_EXCEEDED',
            message: 'Batch size cannot exceed 100 items per request.'
          }
        });
      }

      // Sanitize product IDs
      const cleanIds = [...new Set(product_ids.map(id => Number(id)).filter(id => Number.isInteger(id) && id > 0))];

      if (cleanIds.length === 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_IDS',
            message: 'No valid integer product IDs were provided.'
          }
        });
      }

      // Check which products actually exist
      const [existingProds] = await pool.query(
        'SELECT id FROM products WHERE id IN (?)',
        [cleanIds]
      );
      const validProdIds = existingProds.map(p => p.id);

      // Check which products are already saved by this user
      const [alreadySaved] = await pool.query(
        'SELECT product_id FROM saved_products WHERE user_id = ? AND product_id IN (?)',
        [userId, validProdIds]
      );
      const alreadySavedSet = new Set(alreadySaved.map(s => s.product_id));

      const savedIds = [];
      const skippedIds = [];

      for (const pid of validProdIds) {
        if (alreadySavedSet.has(pid)) {
          skippedIds.push(pid);
        } else {
          await pool.query(
            'INSERT INTO saved_products (user_id, product_id, notes) VALUES (?, ?, ?)',
            [userId, pid, notes || 'Batch saved']
          );
          savedIds.push(pid);
        }
      }

      return res.status(200).json({
        status: 'success',
        message: `Batch save completed: ${savedIds.length} saved, ${skippedIds.length} skipped.`,
        data: {
          saved_count: savedIds.length,
          skipped_count: skippedIds.length,
          saved_ids: savedIds,
          skipped_ids: skippedIds
        }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/v1/saved-products/batch-delete
   * Batch remove bookmarks with strict user ownership enforcement
   */
  async batchDelete(req, res, next) {
    try {
      const userId = req.user.id;
      const { saved_ids } = req.body;

      if (!Array.isArray(saved_ids) || saved_ids.length === 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_INPUT',
            message: 'saved_ids must be a non-empty array of saved product IDs.'
          }
        });
      }

      if (saved_ids.length > 100) {
        return res.status(400).json({
          error: {
            code: 'BATCH_LIMIT_EXCEEDED',
            message: 'Batch size cannot exceed 100 items per request.'
          }
        });
      }

      const cleanIds = [...new Set(saved_ids.map(id => Number(id)).filter(id => Number.isInteger(id) && id > 0))];

      if (cleanIds.length === 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_IDS',
            message: 'No valid integer saved product IDs were provided.'
          }
        });
      }

      const isAdmin = req.user.roles && req.user.roles.includes('admin');
      let deleteSql = 'DELETE FROM saved_products WHERE id IN (?)';
      const params = [cleanIds];

      if (!isAdmin) {
        deleteSql += ' AND user_id = ?';
        params.push(userId);
      }

      const [result] = await pool.query(deleteSql, params);

      return res.status(200).json({
        status: 'success',
        message: `Batch delete completed: ${result.affectedRows} removed.`,
        data: {
          deleted_count: result.affectedRows,
          requested_count: cleanIds.length
        }
      });
    } catch (error) {
      next(error);
    }
  }
};

