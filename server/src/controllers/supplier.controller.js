import pool from '../config/db.js';

export const supplierController = {
  /**
   * GET /api/v1/products/:id/suppliers
   * Retrieve all suppliers and active offers for a specific product
   */
  async getProductSuppliers(req, res, next) {
    try {
      const productId = Number(req.params.id);
      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'Product ID must be a positive integer.'
          }
        });
      }

      // Check product existence
      const [prodCheck] = await pool.query('SELECT id, title FROM products WHERE id = ?', [productId]);
      if (prodCheck.length === 0) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: `Product with ID ${productId} was not found.`
          }
        });
      }

      const query = `
        SELECT 
          so.id AS offer_id,
          s.id AS supplier_id,
          s.name AS supplier_name,
          s.country AS supplier_country,
          s.city AS supplier_city,
          s.latitude AS supplier_latitude,
          s.longitude AS supplier_longitude,
          s.rating AS supplier_rating,
          s.contact_url AS supplier_contact_url,
          so.unit_price,
          so.shipping_cost,
          (so.unit_price + so.shipping_cost) AS total_acquisition_cost,
          so.moq,
          so.estimated_days,
          so.currency,
          so.updated_at
        FROM supplier_offers so
        JOIN suppliers s ON s.id = so.supplier_id
        WHERE so.product_id = ?
        ORDER BY total_acquisition_cost ASC
      `;

      const [offers] = await pool.query(query, [productId]);

      return res.status(200).json({
        status: 'success',
        product: prodCheck[0],
        total_offers: offers.length,
        data: offers
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/v1/suppliers/:id
   * Retrieve single supplier profile and catalog
   */
  async getSupplierById(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'Supplier ID must be a positive integer.'
          }
        });
      }

      const [suppRows] = await pool.query('SELECT * FROM suppliers WHERE id = ?', [id]);
      if (suppRows.length === 0) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: `Supplier with ID ${id} was not found.`
          }
        });
      }

      // Query products offered by this supplier
      const [products] = await pool.query(
        `SELECT 
           so.id AS offer_id,
           p.id AS product_id,
           p.title AS product_title,
           p.category,
           so.unit_price,
           so.shipping_cost,
           so.moq,
           so.estimated_days,
           so.currency
         FROM supplier_offers so
         JOIN products p ON p.id = so.product_id
         WHERE so.supplier_id = ?`,
        [id]
      );

      return res.status(200).json({
        status: 'success',
        data: {
          ...suppRows[0],
          catalog: products
        }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/v1/suppliers/:id/location
   * Retrieve supplier geographical location and coordinates with graceful missing handling
   */
  async getSupplierLocation(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'Supplier ID must be a positive integer.'
          }
        });
      }

      const [suppRows] = await pool.query(
        'SELECT id, name, country, city, address, latitude, longitude FROM suppliers WHERE id = ?',
        [id]
      );
      if (suppRows.length === 0) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: `Supplier with ID ${id} was not found.`
          }
        });
      }

      const supplier = suppRows[0];
      const hasCoordinates = supplier.latitude !== null && supplier.longitude !== null &&
                             !isNaN(Number(supplier.latitude)) && !isNaN(Number(supplier.longitude));

      return res.status(200).json({
        status: 'success',
        data: {
          supplier_id: supplier.id,
          name: supplier.name,
          country: supplier.country,
          city: supplier.city || null,
          address: supplier.address || null,
          latitude: hasCoordinates ? Number(supplier.latitude) : null,
          longitude: hasCoordinates ? Number(supplier.longitude) : null,
          has_coordinates: hasCoordinates,
          map_provider: process.env.MAP_PROVIDER || 'openstreetmap',
          open_street_map_url: hasCoordinates
            ? `https://www.openstreetmap.org/?mlat=${supplier.latitude}&mlon=${supplier.longitude}#map=14/${supplier.latitude}/${supplier.longitude}`
            : null
        }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/v1/products/:id/supplier-comparison
   * Comparative matrix comparing cost, latency, MOQ, and supplier rating
   */
  async getProductSupplierComparison(req, res, next) {
    try {
      const productId = Number(req.params.id);
      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'Product ID must be a positive integer.'
          }
        });
      }

      const [prodCheck] = await pool.query(
        'SELECT id, title, category, base_price, currency FROM products WHERE id = ?',
        [productId]
      );
      if (prodCheck.length === 0) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: `Product with ID ${productId} was not found.`
          }
        });
      }

      // Sorting support
      let orderSql = 'ORDER BY total_acquisition_cost ASC';
      const sort = req.query.sort;
      if (sort === 'cost_desc') {
        orderSql = 'ORDER BY total_acquisition_cost DESC';
      } else if (sort === 'days_asc') {
        orderSql = 'ORDER BY so.estimated_days ASC, total_acquisition_cost ASC';
      } else if (sort === 'rating_desc') {
        orderSql = 'ORDER BY s.rating DESC, total_acquisition_cost ASC';
      } else if (sort === 'moq_asc') {
        orderSql = 'ORDER BY so.moq ASC';
      }

      const query = `
        SELECT 
          so.id AS offer_id,
          s.id AS supplier_id,
          s.name AS supplier_name,
          s.country,
          s.city,
          s.latitude,
          s.longitude,
          s.rating,
          s.contact_url,
          so.unit_price,
          so.shipping_cost,
          (so.unit_price + so.shipping_cost) AS total_acquisition_cost,
          so.moq,
          so.estimated_days,
          so.currency,
          so.updated_at
        FROM supplier_offers so
        JOIN suppliers s ON s.id = so.supplier_id
        WHERE so.product_id = ?
        ${orderSql}
      `;

      const [offers] = await pool.query(query, [productId]);

      // Calculate comparative insights
      let bestPriceOffer = null;
      let fastestShippingOffer = null;
      let highestRatedSupplier = null;
      let totalCostSum = 0;

      if (offers.length > 0) {
        bestPriceOffer = [...offers].sort((a, b) => Number(a.total_acquisition_cost) - Number(b.total_acquisition_cost))[0];
        fastestShippingOffer = [...offers].sort((a, b) => Number(a.estimated_days) - Number(b.estimated_days))[0];
        highestRatedSupplier = [...offers].sort((a, b) => Number(b.rating) - Number(a.rating))[0];
        totalCostSum = offers.reduce((acc, curr) => acc + Number(curr.total_acquisition_cost), 0);
      }

      const averageAcquisitionCost = offers.length > 0 ? (totalCostSum / offers.length).toFixed(2) : null;

      return res.status(200).json({
        status: 'success',
        product: prodCheck[0],
        total_offers: offers.length,
        comparison_summary: {
          average_acquisition_cost: averageAcquisitionCost,
          best_price_offer: bestPriceOffer,
          fastest_shipping_offer: fastestShippingOffer,
          highest_rated_supplier: highestRatedSupplier
        },
        offers
      });
    } catch (error) {
      next(error);
    }
  }
};

