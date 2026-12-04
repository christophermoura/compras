class AppError extends Error {
  constructor(message, statusCode = 500, details) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;
  }
}

class ValidationError extends AppError {
  constructor(message, details) { super(message, 400, details); }
}

class UnauthorizedError extends AppError {
  constructor(message = 'Não autorizado') { super(message, 401); }
}

class ForbiddenError extends AppError {
  constructor(message = 'Acesso negado') { super(message, 403); }
}

class NotFoundError extends AppError {
  constructor(message = 'Recurso não encontrado') { super(message, 404); }
}

class ConflictError extends AppError {
  constructor(message) { super(message, 409); }
}

class UnprocessableError extends AppError {
  constructor(message, details) { super(message, 422, details); }
}

module.exports = {
  AppError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  UnprocessableError,
};
