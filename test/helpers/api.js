// Envia requisições à API e guarda um resumo da requisição (sem token) para o relatório
const request = require('supertest');
const { BASE_URL } = require('./env');

async function send({ method, url, token, body }) {
  let req = request(BASE_URL)[method.toLowerCase()](url).set('Accept', 'application/json');
  if (token) req = req.set('Authorization', `Bearer ${token}`);
  if (body !== undefined) req = req.send(body);
  const res = await req;
  res.sent = {
    method: method.toUpperCase(),
    url: `${BASE_URL}${url}`,
    headers: token ? { Authorization: 'Bearer <token omitido>' } : {},
    body,
  };
  return res;
}

module.exports = { send };
