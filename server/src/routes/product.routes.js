import { Router } from 'express';
import { productController } from '../controllers/product.controller.js';
import { supplierController } from '../controllers/supplier.controller.js';

const router = Router();

// GET /api/v1/products — Catalog list with search, filters, pagination
router.get('/', productController.getProducts);

// GET /api/v1/products/search — Search products endpoint
router.get('/search', productController.searchProducts);

// GET /api/v1/products/:id — Product details
router.get('/:id', productController.getProductById);

// GET /api/v1/products/:id/trends — Historical trend metrics
router.get('/:id/trends', productController.getProductTrends);

// GET /api/v1/products/:id/suppliers — Active supplier offers for product
router.get('/:id/suppliers', supplierController.getProductSuppliers);

// GET /api/v1/products/:id/supplier-comparison — Comparative matrix
router.get('/:id/supplier-comparison', supplierController.getProductSupplierComparison);

export default router;

