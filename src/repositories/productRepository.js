const { db, nextId } = require('../database/inMemoryDb');
const Product = require('../models/Product');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Repository:Product');

const toModel = (row) => (row ? new Product(structuredClone(row)) : null);

module.exports = {
  findAll() {
    logger.debug('Listando todos os produtos', { total: db.products.length });
    return db.products.map(toModel);
  },

  findById(id) {
    logger.debug('Buscando produto por id', { id });
    return toModel(db.products.find((p) => p.id === id));
  },

  create({ name, description, price, stock }) {
    const row = { id: nextId('products'), name, description: description || '', price, stock, createdAt: new Date().toISOString() };
    db.products.push(row);
    logger.info('Produto persistido', { id: row.id, name: row.name });
    return toModel(row);
  },

  updateStock(id, newStock) {
    const row = db.products.find((p) => p.id === id);
    if (!row) {
      logger.warn('Tentativa de atualizar estoque de produto inexistente', { id });
      return null;
    }
    const previous = row.stock;
    row.stock = newStock;
    logger.info('Estoque atualizado', { id, previous, current: newStock });
    return toModel(row);
  },
};
