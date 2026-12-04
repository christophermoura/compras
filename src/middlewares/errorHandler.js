const { AppError, NotFoundError, ValidationError } = require('../utils/errors');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Middleware:Error');

/** Rota inexistente: delega ao errorHandler com um NotFoundError. */
function notFound(req, res, next) {
  logger.warn('Rota não encontrada', { method: req.method, url: req.originalUrl });
  next(new NotFoundError(`Rota ${req.method} ${req.originalUrl} não encontrada`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // JSON malformado no body
  if (err.type === 'entity.parse.failed') {
    logger.warn('Body JSON inválido', { url: req.originalUrl });
    err = new ValidationError('JSON inválido no corpo da requisição');
  }

  if (err instanceof AppError) {
    logger.warn('Erro de negócio tratado', { name: err.name, status: err.statusCode, message: err.message, details: err.details });
    const body = { error: err.name, message: err.message };
    if (err.details) body.details = err.details;
    return res.status(err.statusCode).json(body);
  }

  logger.error('Erro inesperado', { error: err, url: req.originalUrl, method: req.method });
  return res.status(500).json({ error: 'InternalServerError', message: 'Erro interno no servidor' });
}

module.exports = { notFound, errorHandler };
