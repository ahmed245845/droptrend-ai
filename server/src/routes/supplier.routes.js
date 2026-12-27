import { Router } from 'express';
import { supplierController } from '../controllers/supplier.controller.js';

const router = Router();

// GET /api/v1/suppliers/:id — Single supplier profile and catalog
router.get('/:id', supplierController.getSupplierById);

// GET /api/v1/suppliers/:id/location — Geolocation and map coordinates
router.get('/:id/location', supplierController.getSupplierLocation);

export default router;

