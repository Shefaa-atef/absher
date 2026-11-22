import { config } from '../config/index.js';

// Last middleware in the chain. Every error becomes { error: { message, details } }.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  const status = Number.isInteger(err.status) ? err.status : 500;
  if (status >= 500) console.error(err);

  const hideDetails = status >= 500 && config.env === 'production';
  res.status(status).json({
    error: {
      message: hideDetails ? 'Something went wrong' : err.message,
      ...(err.details && !hideDetails ? { details: err.details } : {}),
    },
  });
}
