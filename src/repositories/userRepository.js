const { db, nextId } = require('../database/inMemoryDb');
const User = require('../models/User');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Repository:User');

const toModel = (row) => (row ? new User(structuredClone(row)) : null);

module.exports = {
  findById(id) {
    logger.debug('Buscando usuário por id', { id });
    return toModel(db.users.find((u) => u.id === id));
  },

  findByEmail(email) {
    logger.debug('Buscando usuário por email', { email });
    const normalized = email.toLowerCase();
    return toModel(db.users.find((u) => u.email.toLowerCase() === normalized));
  },

  create({ name, email, passwordHash }) {
    const row = { id: nextId('users'), name, email, passwordHash, createdAt: new Date().toISOString() };
    db.users.push(row);
    logger.info('Usuário persistido', { id: row.id, email: row.email });
    return toModel(row);
  },
};
