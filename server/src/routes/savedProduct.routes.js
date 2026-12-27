import { Router } from 'express';
import { savedProductController } from '../controllers/savedProduct.controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// All saved products routes require verified user authentication
router.use(authenticateToken);

// Batch operations (must be before /:id)
router.post('/batch', savedProductController.batchSave);
router.post('/batch-delete', savedProductController.batchDelete);

// POST /api/v1/saved-products — Save product
router.post('/', savedProductController.saveProduct);

// GET /api/v1/saved-products — Retrieve user's saved products
router.get('/', savedProductController.getSavedProducts);

// DELETE /api/v1/saved-products/:id — Remove saved product
router.delete('/:id', savedProductController.deleteSavedProduct);

export default router;

