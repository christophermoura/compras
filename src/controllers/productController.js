const { Router } = require('express');
const productService = require('../services/productService');
const authenticate = require('../middlewares/authMiddleware');
const { ValidationError } = require('../utils/errors');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Controller:Product');
const router = Router();

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new ValidationError('id deve ser um inteiro positivo');
  return id;
}

// GET /products - lista produtos (público)
router.get('/products', (req, res, next) => {
  try {
    logger.debug('GET /products');
    res.json(productService.list());
  } catch (error) {
    next(error);
  }
});

// GET /products/:id - detalhe de um produto (público)
router.get('/products/:id', (req, res, next) => {
  try {
    logger.debug('GET /products/:id', { id: req.params.id });
    res.json(productService.getById(parseId(req.params.id)));
  } catch (error) {
    next(error);
  }
});

// POST /products - cadastra produto (autenticado)
router.post('/products', authenticate, (req, res, next) => {
  try {
    logger.debug('POST /products', { userId: req.user.id });
    res.status(201).json(productService.create(req.body));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
