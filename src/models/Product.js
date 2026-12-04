const { ValidationError } = require('../utils/errors');

class Product {
  constructor({ id, name, description, price, stock, createdAt }) {
    this.id = id;
    this.name = name;
    this.description = description || '';
    this.price = price;
    this.stock = stock;
    this.createdAt = createdAt || new Date().toISOString();
  }

  static validate({ name, description, price, stock } = {}) {
    const errors = [];
    if (!name || typeof name !== 'string' || !name.trim()) errors.push('name é obrigatório');
    if (description !== undefined && typeof description !== 'string') errors.push('description deve ser texto');
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) errors.push('price deve ser um número maior que zero');
    if (!Number.isInteger(stock) || stock < 0) errors.push('stock deve ser um inteiro maior ou igual a zero');
    if (errors.length) throw new ValidationError('Dados de produto inválidos', errors);
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      price: this.price,
      stock: this.stock,
      createdAt: this.createdAt,
    };
  }
}

module.exports = Product;
