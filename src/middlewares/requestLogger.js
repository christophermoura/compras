const { randomUUID } = require('crypto');
const requestContext = require('../utils/requestContext');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Middleware:Request');

/**
 * Gera um requestId (ou reaproveita o header X-Request-Id), devolve no header da resposta
 * e registra entrada/saída de cada requisição com duração e status.
 */
module.exports = function requestLogger(req, res, next) {
  const requestId = req.get('X-Request-Id') || randomUUID();
  res.set('X-Request-Id', requestId);
  const start = process.hrtime.bigint();

  requestContext.run({ requestId }, () => {
    logger.info('Requisição recebida', { method: req.method, url: req.originalUrl, ip: req.ip });

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
      const meta = { method: req.method, url: req.originalUrl, status: res.statusCode, durationMs: Number(durationMs.toFixed(2)) };
      requestContext.run({ requestId }, () => {
        if (res.statusCode >= 500) logger.error('Requisição finalizada com erro', meta);
        else if (res.statusCode >= 400) logger.warn('Requisição finalizada com falha do cliente', meta);
        else logger.info('Requisição finalizada', meta);
      });
    });

    next();
  });
};
