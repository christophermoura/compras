const path = require('path');

module.exports = {
  port: Number(process.env.PORT) || 3000,
  jwt: {
    secret: process.env.JWT_SECRET || 'compras-super-secret-dev-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  log: {
    level: process.env.LOG_LEVEL || 'debug',
    file: process.env.LOG_FILE || path.join(__dirname, '..', '..', 'logs', 'app.log'),
  },
};
