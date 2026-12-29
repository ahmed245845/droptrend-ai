import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import apiRouter from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Utility Middleware
app.use(helmet());
app.use(cookieParser());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'DropTrend AI Backend API is running',
    version: '1.0.0',
    documentation: '/api/v1/health'
  });
});

// Mount API v1 router
app.use('/api/v1', apiRouter);

// Error Handling Middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Start server if run directly (and not in test runner or Vercel serverless)
let serverInstance = null;
const isRunningTests = process.env.NODE_ENV === 'test' || (process.argv[1] && /test/i.test(process.argv[1]));
const isVercel = Boolean(process.env.VERCEL);

if (!isRunningTests && !isVercel) {
  serverInstance = app.listen(PORT, () => {
    console.log(`[DropTrend AI] Server listening on port ${PORT}`);
    console.log(`[DropTrend AI] Health check available at http://localhost:${PORT}/api/v1/health`);
  });
}

export { serverInstance };
export default app;