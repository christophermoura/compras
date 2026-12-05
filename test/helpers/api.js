// Envia requisições à API e guarda um resumo da requisição (sem token) para o relatório
const request = require('supertest');
const { BASE_URL } = require('./env');

/**
 * `target` é a URL da API no ar (padrão: BASE_URL do .env) ou o próprio `app` do Express,
 * para testes que rodam a API dentro do processo de teste (ver helpers/inProcessApp.js).
 */
async function send({ method, url, token, body, target = BASE_URL }) {
  let req = request(target)[method.toLowerCase()](url).set('Accept', 'application/json');
  if (token) req = req.set('Authorization', `Bearer ${token}`);
  if (body !== undefined) req = req.send(body);
  const res = await req;
  res.sent = {
    method: method.toUpperCase(),
    url: typeof target === 'string' ? `${target}${url}` : `[API em processo]${url}`,
    headers: token ? { Authorization: 'Bearer <token omitido>' } : {},
    body,
  };
  return res;
}

module.exports = { send };
