import { Router } from 'express';
import { testDbConnection } from '../config/db.js';

const router = Router();

// Basic API health check
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'DropTrend AI API',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Database connectivity check
router.get('/db', async (req, res) => {
  try {
    const dbStatus = await testDbConnection();
    res.status(200).json({
      status: 'ok',
      database: dbStatus
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      message: 'Database connection failed',
      error: error.message
    });
  }
});

export default router;
