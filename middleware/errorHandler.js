import { ApiError } from '../utils/ApiError.js';

export function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

const DATABASE_UNAVAILABLE = new Set([
  'ECONNREFUSED',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'ER_NO_SUCH_TABLE',
  'PROTOCOL_CONNECTION_LOST',
  'ETIMEDOUT',
]);

// Express identifies error middleware by its four arguments.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  let statusCode = 500;
  let message = 'Something went wrong on our side. Please try again.';
  let errors;

  if (error instanceof ApiError) {
    ({ statusCode, message, errors } = error);
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body is not valid JSON.';
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large.';
  } else if (DATABASE_UNAVAILABLE.has(error.code)) {
    statusCode = 503;
    message = 'The database is unavailable. Please try again shortly.';
  }

  // Details stay in the server log and are never sent to the client.
  if (statusCode >= 500) console.error(error);

  res.status(statusCode).json({ success: false, message, ...(errors && { errors }) });
}
