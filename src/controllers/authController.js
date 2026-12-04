const { Router } = require('express');
const authService = require('../services/authService');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Controller:Auth');
const router = Router();

// POST /auth/register - cadastro de usuário
router.post('/auth/register', async (req, res, next) => {
  try {
    logger.debug('POST /auth/register', { email: req.body?.email });
    const user = await authService.register(req.body);
    res.status(201).json(user);
  } catch (error) {
    next(error);
  }
});

// POST /auth/login - login de usuário (retorna JWT)
router.post('/auth/login', async (req, res, next) => {
  try {
    logger.debug('POST /auth/login', { email: req.body?.email });
    const result = await authService.login(req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
