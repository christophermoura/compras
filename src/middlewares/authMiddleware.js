const authService = require('../services/authService');
const { AppError, UnauthorizedError } = require('../utils/errors');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Middleware:Auth');

/** Exige um header "Authorization: Bearer <token>" válido e popula req.user. */
module.exports = function authenticate(req, res, next) {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    logger.warn('Requisição sem token Bearer', { url: req.originalUrl });
    return next(new UnauthorizedError('Token de autenticação não informado'));
  }

  try {
    const payload = authService.verifyToken(token);
    req.user = { id: payload.sub, email: payload.email, name: payload.name };
    logger.debug('Usuário autenticado', { userId: req.user.id });
    return next();
  } catch (error) {
    // Qualquer falha na verificação vira UnauthorizedError (401), nunca um 500
    return next(error instanceof AppError ? error : new UnauthorizedError('Token inválido'));
  }
};
