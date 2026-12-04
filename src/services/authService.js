const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const userRepository = require('../repositories/userRepository');
const { ConflictError, UnauthorizedError } = require('../utils/errors');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Service:Auth');

module.exports = {
  async register({ name, email, password } = {}) {
    logger.debug('Iniciando cadastro de usuário', { email });
    User.validateRegistration({ name, email, password });

    if (userRepository.findByEmail(email)) {
      logger.warn('Cadastro recusado: email já existe', { email });
      throw new ConflictError('Já existe um usuário cadastrado com este email');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = userRepository.create({ name: name.trim(), email: email.trim().toLowerCase(), passwordHash });
    logger.info('Usuário cadastrado com sucesso', { userId: user.id });
    return user;
  },

  async login({ email, password } = {}) {
    logger.debug('Tentativa de login', { email });
    User.validateLogin({ email, password });

    const user = userRepository.findByEmail(email);
    if (!user) {
      logger.warn('Login falhou: usuário não encontrado', { email });
      throw new UnauthorizedError('Email ou senha inválidos');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      logger.warn('Login falhou: senha incorreta', { userId: user.id });
      throw new UnauthorizedError('Email ou senha inválidos');
    }

    const token = jwt.sign({ sub: user.id, email: user.email, name: user.name }, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });
    logger.info('Login realizado com sucesso', { userId: user.id });
    return { token, tokenType: 'Bearer', expiresIn: config.jwt.expiresIn, user };
  },

  verifyToken(token) {
    try {
      return jwt.verify(token, config.jwt.secret);
    } catch (error) {
      logger.warn('Token inválido ou expirado', { reason: error.message });
      throw new UnauthorizedError(error.name === 'TokenExpiredError' ? 'Token expirado' : 'Token inválido');
    }
  },
};
