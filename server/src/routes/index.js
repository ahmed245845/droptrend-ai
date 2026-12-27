import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import profitEstimateRoutes from './profitEstimate.routes.js';
import productRoutes from './product.routes.js';
import supplierRoutes from './supplier.routes.js';
import savedProductRoutes from './savedProduct.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import aiRoutes from './ai.routes.js';
import messagingRoutes from './messaging.routes.js';
import paymentRoutes from './payment.routes.js';
import jobRoutes from './job.routes.js';
import adminRoutes from './admin.routes.js';

const apiRouter = Router();

// Mount versioned routes under /api/v1
apiRouter.use('/health', healthRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/profit-estimates', profitEstimateRoutes);
apiRouter.use('/products', productRoutes);
apiRouter.use('/suppliers', supplierRoutes);
apiRouter.use('/saved-products', savedProductRoutes);
apiRouter.use('/dashboard', dashboardRoutes);
apiRouter.use('/ai', aiRoutes);
apiRouter.use('/notifications', messagingRoutes);
apiRouter.use('/payments', paymentRoutes);
apiRouter.use('/jobs', jobRoutes);
apiRouter.use('/admin', adminRoutes);

export default apiRouter;
