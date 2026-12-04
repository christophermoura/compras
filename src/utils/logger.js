const fs = require('fs');
const path = require('path');
const config = require('../config');
const requestContext = require('./requestContext');

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const COLORS = { error: '\x1b[31m', warn: '\x1b[33m', info: '\x1b[36m', debug: '\x1b[90m' };
const RESET = '\x1b[0m';

const currentLevel = LEVELS[config.log.level] ?? LEVELS.debug;

fs.mkdirSync(path.dirname(config.log.file), { recursive: true });
const fileStream = fs.createWriteStream(config.log.file, { flags: 'a' });

function serializeMeta(meta) {
  if (!meta) return undefined;
  if (meta instanceof Error) {
    return { name: meta.name, message: meta.message, stack: meta.stack };
  }
  const result = { ...meta };
  if (result.error instanceof Error) {
    result.error = { name: result.error.name, message: result.error.message, stack: result.error.stack };
  }
  return result;
}

function write(level, layer, message, meta) {
  if (LEVELS[level] > currentLevel) return;

  const { requestId } = requestContext.get();
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    layer,
    requestId,
    message,
    meta: serializeMeta(meta),
  };

  // Arquivo: uma linha JSON por evento (fácil de filtrar com grep/jq)
  fileStream.write(JSON.stringify(entry) + '\n');

  // Console: formato legível
  const rid = requestId ? ` [${requestId}]` : '';
  const metaStr = entry.meta ? ` ${JSON.stringify(entry.meta)}` : '';
  const line = `${entry.timestamp} ${COLORS[level]}${level.toUpperCase().padEnd(5)}${RESET} [${layer}]${rid} ${message}${metaStr}`;
  (level === 'error' ? console.error : console.log)(line);
}

/**
 * Cria um logger associado a uma camada da aplicação.
 * Ex.: const logger = createLogger('Service:Purchase');
 */
function createLogger(layer) {
  return {
    error: (message, meta) => write('error', layer, message, meta),
    warn: (message, meta) => write('warn', layer, message, meta),
    info: (message, meta) => write('info', layer, message, meta),
    debug: (message, meta) => write('debug', layer, message, meta),
  };
}

module.exports = { createLogger };
