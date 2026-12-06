const AppError = require('../utils/AppError');

function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // Mongoose duplicate key error
  if (err && err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    if (fields.includes('email')) {
      message = 'An account with this email already exists.';
    } else {
      message = 'Duplicate record already exists.';
    }
  } else if (err && err.name === 'ValidationError') {
    statusCode = 400;
    const msgs = Object.values(err.errors || {}).map((e) => e.message);
    message = msgs.join('; ') || 'Validation failed.';
  } else if (err && err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'ID'} format.`;
  }

  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(err.details ? { details: err.details } : {}),
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
