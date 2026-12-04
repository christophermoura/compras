const Purchase = require('../models/Purchase');
const productRepository = require('../repositories/productRepository');
const purchaseRepository = require('../repositories/purchaseRepository');
const { NotFoundError, ForbiddenError, UnprocessableError } = require('../utils/errors');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Service:Purchase');

module.exports = {
  /**
   * Realiza uma compra: valida os itens, confere estoque de todos os produtos
   * ANTES de alterar qualquer coisa, calcula o total, baixa o estoque e grava a compra.
   */
  create(userId, { items, paymentMethod } = {}) {
    logger.info('Iniciando processamento de compra', { userId, itemsCount: Array.isArray(items) ? items.length : 0 });
    Purchase.validate({ items, paymentMethod });

    const notFound = [];
    const insufficient = [];
    const resolved = items.map(({ productId, quantity }) => {
      const product = productRepository.findById(productId);
      if (!product) {
        notFound.push(productId);
        return null;
      }
      if (product.stock < quantity) {
        insufficient.push({ productId, requested: quantity, available: product.stock });
      }
      return { product, quantity };
    });

    if (notFound.length) {
      logger.warn('Compra recusada: produtos inexistentes', { userId, notFound });
      throw new NotFoundError(`Produto(s) não encontrado(s): ${notFound.join(', ')}`);
    }
    if (insufficient.length) {
      logger.warn('Compra recusada: estoque insuficiente', { userId, insufficient });
      throw new UnprocessableError('Estoque insuficiente para um ou mais produtos', insufficient);
    }

    const purchaseItems = resolved.map(({ product, quantity }) => ({
      productId: product.id,
      name: product.name,
      unitPrice: product.price,
      quantity,
      subtotal: Purchase.round(product.price * quantity),
    }));
    const total = Purchase.round(purchaseItems.reduce((sum, i) => sum + i.subtotal, 0));

    resolved.forEach(({ product, quantity }) => productRepository.updateStock(product.id, product.stock - quantity));

    const purchase = purchaseRepository.create({
      userId,
      items: purchaseItems,
      total,
      paymentMethod,
      status: Purchase.STATUS.COMPLETED,
    });

    logger.info('Compra realizada com sucesso', { purchaseId: purchase.id, userId, total });
    return purchase;
  },

  listByUser(userId) {
    return purchaseRepository.findByUserId(userId);
  },

  getById(userId, purchaseId) {
    const purchase = purchaseRepository.findById(purchaseId);
    if (!purchase) {
      logger.warn('Compra não encontrada', { purchaseId, userId });
      throw new NotFoundError(`Compra ${purchaseId} não encontrada`);
    }
    if (purchase.userId !== userId) {
      logger.warn('Acesso negado à compra de outro usuário', { purchaseId, userId, ownerId: purchase.userId });
      throw new ForbiddenError('Você não tem permissão para acessar esta compra');
    }
    return purchase;
  },
};
