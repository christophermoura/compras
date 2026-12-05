// Carrega a API dentro do processo de teste (sem abrir porta) para cenários que não podem
// ser provocados via HTTP contra a API no ar, como o banco em memória indisponível.
const path = require('path');
const { ROOT } = require('./env');

// Logs da API em processo: só erros, num arquivo separado do log da API no ar
process.env.LOG_LEVEL = process.env.IN_PROCESS_LOG_LEVEL || 'error';
process.env.LOG_FILE = path.join(ROOT, process.env.IN_PROCESS_LOG_FILE || 'logs/test-in-process.log');

const app = require(path.join(ROOT, 'src/server'));
const { db } = require(path.join(ROOT, 'src/database/inMemoryDb'));

/**
 * Substitui temporariamente uma coleção do banco em memória, executa `fn` e restaura a coleção,
 * mesmo que `fn` falhe.
 */
async function withCollection(name, value, fn) {
  const original = db[name];
  db[name] = value;
  try {
    return await fn();
  } finally {
    db[name] = original;
  }
}

module.exports = { app, db, withCollection };
