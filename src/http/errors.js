class AppError extends Error {
  constructor(message, statusCode = 500, code = 'APP_ERROR', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

class ValidationError extends AppError {
  constructor(message, details = null) {
    super(message, 400, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

function sendError(res, req, statusCode, message, code = 'ERROR', details = null) {
  const body = {
    ok: false,
    error: message,
    code,
    requestId: req?.requestId || ''
  };
  if (details !== null && details !== undefined) {
    body.details = details;
  }
  res.status(statusCode).json(body);
}

function handleRouteError(req, res, error) {
  if (error instanceof AppError) {
    sendError(res, req, error.statusCode, error.message, error.code, error.details);
    return;
  }
  sendError(res, req, 500, error?.message || 'Internal server error', 'INTERNAL_ERROR');
}

module.exports = {
  AppError,
  ValidationError,
  sendError,
  handleRouteError
};
