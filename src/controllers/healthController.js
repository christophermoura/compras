const { Router } = require('express');
const { db } = require('../database/inMemoryDb');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Controller:Health');
const router = Router();

const COLLECTIONS = ['users', 'products', 'purchases'];

/** Verifica o banco sem acessar coleções inválidas: só conta as que são arrays. */
function checkDatabase() {
  const database = { status: COLLECTIONS.every((name) => Array.isArray(db[name])) ? 'UP' : 'DOWN' };
  for (const name of COLLECTIONS) {
    if (Array.isArray(db[name])) database[name] = db[name].length;
  }
  return database;
}

router.get('/health', (req, res) => {
  const memory = process.memoryUsage();
  const status = {
    status: 'UP',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    checks: {
      database: checkDatabase(),
      memory: { rssMB: +(memory.rss / 1024 / 1024).toFixed(1), heapUsedMB: +(memory.heapUsed / 1024 / 1024).toFixed(1) },
    },
  };
  const healthy = status.checks.database.status === 'UP';
  if (!healthy) status.status = 'DOWN';
  logger.debug('Health check executado', { status: status.status });
  res.status(healthy ? 200 : 503).json(status);
});

module.exports = router;
