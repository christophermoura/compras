const { ValidationError } = require('../utils/errors');

const PAYMENT_METHODS = ['pix', 'credit_card', 'debit_card', 'boleto'];
const STATUS = { COMPLETED: 'completed' };

class Purchase {
  constructor({ id, userId, items, total, paymentMethod, status, createdAt }) {
    this.id = id;
    this.userId = userId;
    this.items = items; // [{ productId, name, unitPrice, quantity, subtotal }]
    this.total = total;
    this.paymentMethod = paymentMethod;
    this.status = status || STATUS.COMPLETED;
    this.createdAt = createdAt || new Date().toISOString();
  }

  static validate({ items, paymentMethod } = {}) {
    const errors = [];

    if (!Array.isArray(items) || items.length === 0) {
      errors.push('items deve ser uma lista com ao menos um produto');
    } else {
      const seen = new Set();
      items.forEach((item, i) => {
        if (!item || !Number.isInteger(item.productId) || item.productId <= 0) {
          errors.push(`items[${i}].productId deve ser um inteiro positivo`);
        } else if (seen.has(item.productId)) {
          errors.push(`items[${i}].productId ${item.productId} está duplicado`);
        } else {
          seen.add(item.productId);
        }
        if (!item || !Number.isInteger(item.quantity) || item.quantity <= 0) {
          errors.push(`items[${i}].quantity deve ser um inteiro maior que zero`);
        }
      });
    }

    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      errors.push(`paymentMethod deve ser um de: ${PAYMENT_METHODS.join(', ')}`);
    }

    if (errors.length) throw new ValidationError('Dados de compra inválidos', errors);
  }

  /** Arredonda valores monetários para 2 casas decimais. */
  static round(value) {
    return Math.round(value * 100) / 100;
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      items: this.items,
      total: this.total,
      paymentMethod: this.paymentMethod,
      status: this.status,
      createdAt: this.createdAt,
    };
  }
}

Purchase.PAYMENT_METHODS = PAYMENT_METHODS;
Purchase.STATUS = STATUS;

module.exports = Purchase;
