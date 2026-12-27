/**
 * Centralized API Error Handling Middleware
 * Follows DropTrend AI SRS and API specifications
 */
export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || err.status || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  const response = {
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: statusCode === 500 && isProduction 
        ? 'An unexpected error occurred. Please try again later.' 
        : err.message || 'Internal Server Error',
      ...(err.details ? { details: err.details } : {})
    }
  };

  if (!isProduction && statusCode === 500 && err.stack) {
    response.error.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

/**
 * 404 Route Not Found Middleware
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `The requested endpoint ${req.method} ${req.originalUrl} does not exist.`
    }
  });
}
