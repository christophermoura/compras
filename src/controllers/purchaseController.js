const { Router } = require('express');
const purchaseService = require('../services/purchaseService');
const authenticate = require('../middlewares/authMiddleware');
const { ValidationError } = require('../utils/errors');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Controller:Purchase');
const router = Router();

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new ValidationError('id deve ser um inteiro positivo');
  return id;
}

// POST /purchases - realiza uma compra (autenticado)
router.post('/purchases', authenticate, (req, res, next) => {
  try {
    logger.debug('POST /purchases', { userId: req.user.id });
    res.status(201).json(purchaseService.create(req.user.id, req.body));
  } catch (error) {
    next(error);
  }
});

// GET /purchases - lista compras do usuário logado (autenticado)
router.get('/purchases', authenticate, (req, res, next) => {
  try {
    logger.debug('GET /purchases', { userId: req.user.id });
    res.json(purchaseService.listByUser(req.user.id));
  } catch (error) {
    next(error);
  }
});

// GET /purchases/:id - detalhe de uma compra do usuário logado (autenticado)
router.get('/purchases/:id', authenticate, (req, res, next) => {
  try {
    logger.debug('GET /purchases/:id', { userId: req.user.id, id: req.params.id });
    res.json(purchaseService.getById(req.user.id, parseId(req.params.id)));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
