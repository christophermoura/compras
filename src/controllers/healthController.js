const { Router } = require('express');
const { db } = require('../database/inMemoryDb');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Controller:Health');
const router = Router();

router.get('/health', (req, res) => {
  const memory = process.memoryUsage();
  const status = {
    status: 'UP',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    checks: {
      database: {
        status: Array.isArray(db.users) && Array.isArray(db.products) && Array.isArray(db.purchases) ? 'UP' : 'DOWN',
        users: db.users.length,
        products: db.products.length,
        purchases: db.purchases.length,
      },
      memory: { rssMB: +(memory.rss / 1024 / 1024).toFixed(1), heapUsedMB: +(memory.heapUsed / 1024 / 1024).toFixed(1) },
    },
  };
  const healthy = status.checks.database.status === 'UP';
  if (!healthy) status.status = 'DOWN';
  logger.debug('Health check executado', { status: status.status });
  res.status(healthy ? 200 : 503).json(status);
});

module.exports = router;
