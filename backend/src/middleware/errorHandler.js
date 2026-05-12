import { AppError } from '../utils/errors.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err instanceof AppError ? err.statusCode : err.statusCode || 500;
  let message =
    err instanceof AppError
      ? err.message
      : status === 500
        ? 'Internal server error'
        : err.message || 'Error';

  if (err.code === 11000) {
    status = 409;
    message = 'Duplicate key — already exists';
  }

  if (status === 500 && process.env.NODE_ENV !== 'production') {
    console.error(err);
  }

  res.status(status).json({ message });
}
