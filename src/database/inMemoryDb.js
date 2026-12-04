const bcrypt = require('bcryptjs');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Database');

/**
 * Banco de dados em memória. Os dados são perdidos ao reiniciar a aplicação
 * e recriados a partir de ./seed.json.
 */
const db = {
  users: [],
  products: [],
  purchases: [],
  sequences: { users: 0, products: 0, purchases: 0 },
};

const round = (n) => Math.round(n * 100) / 100;

function nextId(collection) {
  db.sequences[collection] += 1;
  return db.sequences[collection];
}

function seed() {
  const seedData = require('./seed.json');

  seedData.users.forEach(({ password, ...u }) =>
    db.users.push({ id: nextId('users'), ...u, passwordHash: bcrypt.hashSync(password, 10), createdAt: new Date().toISOString() })
  );

  seedData.products.forEach((p) => db.products.push({ id: nextId('products'), ...p, createdAt: new Date().toISOString() }));

  // Compras do seed: nome, preço unitário, subtotal e total são derivados dos produtos (não baixam estoque)
  seedData.purchases.forEach(({ userId, paymentMethod, items }) => {
    const purchaseItems = items.map(({ productId, quantity }) => {
      const product = db.products.find((p) => p.id === productId);
      return { productId, name: product.name, unitPrice: product.price, quantity, subtotal: round(product.price * quantity) };
    });
    const total = round(purchaseItems.reduce((sum, i) => sum + i.subtotal, 0));
    db.purchases.push({
      id: nextId('purchases'), userId, paymentMethod, items: purchaseItems, total, status: 'completed', createdAt: new Date().toISOString(),
    });
  });

  logger.info('Banco em memória inicializado com dados de teste', {
    users: db.users.length,
    products: db.products.length,
    purchases: db.purchases.length,
  });
}

seed();

module.exports = { db, nextId };
