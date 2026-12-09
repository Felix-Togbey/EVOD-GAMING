import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(404, `No route matches ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, _req, res, _next) {
  let status = error.statusCode || 500;
  let message = error.message || 'Unexpected server error.';
  let details = error.details;

  if (error.name === 'ZodError') {
    status = 422;
    message = 'Please check the submitted data.';
    details = error.flatten();
  }

  if (error.code === 'P2002') {
    status = 409;
    message = 'A record with the same unique value already exists.';
    details = { field: error.meta?.target };
  } else if (error.code === 'P2025') {
    status = 404;
    message = 'The requested record was not found.';
  }

  if (status >= 500 && env.isProd) message = 'Unexpected server error.';
  if (status >= 500) console.error(error);

  res.status(status).json({
    error: message,
    ...(details ? { details } : {}),
  });
}
