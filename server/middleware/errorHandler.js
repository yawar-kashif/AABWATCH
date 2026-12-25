import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Handle malformed JSON request bodies cleanly
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON payload in request body.',
      code: 'INVALID_JSON',
    });
  }

  const rawStatus = Number(err?.statusCode || err?.status || 500);
  const status = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;

  let message = err?.message || 'An unexpected server error occurred.';
  if (status === 429 || String(message).includes('RESOURCE_EXHAUSTED')) {
    message = 'The AI service is temporarily rate limited. Please retry shortly.';
  } else if (
    String(message).includes('API_KEY_INVALID') ||
    String(message).includes('PERMISSION_DENIED')
  ) {
    message = 'The configured Gemini API key was rejected. Check Settings > Secrets.';
  } else if (status >= 500 && env.isProduction) {
    message = 'An internal server error occurred.';
  }

  if (status >= 500) {
    console.error(`[AABWATCH Server Error] ${req.method} ${req.originalUrl}: ${err?.message || err}`);
  }

  return res.status(status).json({
    error: message,
    code: err?.code || undefined,
  });
}
