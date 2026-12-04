const { AsyncLocalStorage } = require('async_hooks');

// Guarda dados da requisição corrente (ex.: requestId) para correlacionar logs entre camadas
const storage = new AsyncLocalStorage();

module.exports = {
  run: (context, callback) => storage.run(context, callback),
  get: () => storage.getStore() || {},
};
