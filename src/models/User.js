const { ValidationError } = require('../utils/errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class User {
  constructor({ id, name, email, passwordHash, createdAt }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.passwordHash = passwordHash;
    this.createdAt = createdAt || new Date().toISOString();
  }

  /** Valida os dados de entrada do cadastro. Lança ValidationError com a lista de problemas. */
  static validateRegistration({ name, email, password } = {}) {
    const errors = [];
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      errors.push('name é obrigatório e deve ter ao menos 2 caracteres');
    }
    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email)) {
      errors.push('email é obrigatório e deve ser válido');
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      errors.push('password é obrigatório e deve ter ao menos 6 caracteres');
    }
    if (errors.length) throw new ValidationError('Dados de cadastro inválidos', errors);
  }

  static validateLogin({ email, password } = {}) {
    const errors = [];
    if (!email || typeof email !== 'string') errors.push('email é obrigatório');
    if (!password || typeof password !== 'string') errors.push('password é obrigatório');
    if (errors.length) throw new ValidationError('Dados de login inválidos', errors);
  }

  /** Representação pública (nunca expõe o hash da senha). */
  toJSON() {
    return { id: this.id, name: this.name, email: this.email, createdAt: this.createdAt };
  }
}

module.exports = User;
