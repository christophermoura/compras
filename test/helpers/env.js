// Carrega o .env da raiz do projeto e expõe as variáveis de ambiente usadas nos testes
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const required = ['BASE_URL', 'SWAGGER_PATH', 'USER_EMAIL', 'USER_PASSWORD', 'OTHER_USER_EMAIL', 'OTHER_USER_PASSWORD', 'INVALID_PASSWORD'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) throw new Error(`Variáveis ausentes no .env: ${missing.join(', ')}`);

module.exports = {
  ROOT: path.join(__dirname, '..', '..'),
  BASE_URL: process.env.BASE_URL,
  SWAGGER_PATH: process.env.SWAGGER_PATH,
  USER: { email: process.env.USER_EMAIL, password: process.env.USER_PASSWORD },
  OTHER_USER: { email: process.env.OTHER_USER_EMAIL, password: process.env.OTHER_USER_PASSWORD },
  INVALID_PASSWORD: process.env.INVALID_PASSWORD,
};
