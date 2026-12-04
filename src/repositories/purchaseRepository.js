const { db, nextId } = require('../database/inMemoryDb');
const Purchase = require('../models/Purchase');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Repository:Purchase');

const toModel = (row) => (row ? new Purchase(structuredClone(row)) : null);

module.exports = {
  findByUserId(userId) {
    const rows = db.purchases.filter((p) => p.userId === userId);
    logger.debug('Listando compras do usuário', { userId, total: rows.length });
    return rows.map(toModel);
  },

  findById(id) {
    logger.debug('Buscando compra por id', { id });
    return toModel(db.purchases.find((p) => p.id === id));
  },

  create({ userId, items, total, paymentMethod, status }) {
    const row = {
      id: nextId('purchases'),
      userId,
      items: structuredClone(items),
      total,
      paymentMethod,
      status,
      createdAt: new Date().toISOString(),
    };
    db.purchases.push(row);
    logger.info('Compra persistida', { id: row.id, userId, total });
    return toModel(row);
  },
};
