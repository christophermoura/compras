const Product = require('../models/Product');
const productRepository = require('../repositories/productRepository');
const { NotFoundError } = require('../utils/errors');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Service:Product');

module.exports = {
  list() {
    const products = productRepository.findAll();
    logger.debug('Produtos listados', { total: products.length });
    return products;
  },

  getById(id) {
    const product = productRepository.findById(id);
    if (!product) {
      logger.warn('Produto não encontrado', { id });
      throw new NotFoundError(`Produto ${id} não encontrado`);
    }
    return product;
  },

  create(data = {}) {
    Product.validate(data);
    const product = productRepository.create({
      name: data.name.trim(),
      description: data.description,
      price: Math.round(data.price * 100) / 100,
      stock: data.stock,
    });
    logger.info('Produto criado', { productId: product.id });
    return product;
  },
};
