// Chamadas reutilizáveis à API de Compras.
// Toda requisição recebe a tag `operacao` (verbo + endpoint do Swagger), usada nos
// thresholds e no relatório, e um check do status de sucesso esperado.
import http from 'k6/http';
import { check } from 'k6';
import { env } from './env.js';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/**
 * `setup: true` marca a requisição como preparação de dados: recebe a tag operacao="setup"
 * e fica fora dos thresholds e das métricas por operação.
 */
function request(op, method, path, { body, token, expectedStatus, setup = false }) {
  const operacao = setup ? 'setup' : op;
  const headers = { ...JSON_HEADERS };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = http.request(method, `${env.BASE_URL}${path}`, body === undefined ? null : JSON.stringify(body), {
    headers,
    tags: { operacao, name: operacao },
    responseCallback: http.expectedStatuses(expectedStatus),
  });
  check(res, { [`${op} → ${expectedStatus}`]: (r) => r.status === expectedStatus }, { operacao });
  return res;
}

const json = (res) => {
  try { return res.json(); } catch (e) { return null; }
};

export const health = () => request('GET /health', 'GET', '/health', { expectedStatus: 200 });

export const register = (user) => request('POST /auth/register', 'POST', '/auth/register', { body: user, expectedStatus: 201 });

export function login({ email, password }, { setup = false } = {}) {
  const res = request('POST /auth/login', 'POST', '/auth/login', { body: { email, password }, expectedStatus: 200, setup });
  const body = json(res);
  return body && body.token;
}

export const listProducts = () => request('GET /products', 'GET', '/products', { expectedStatus: 200 });

export function createProduct(token, product, { setup = false } = {}) {
  const res = request('POST /products', 'POST', '/products', { body: product, token, expectedStatus: 201, setup });
  return json(res);
}

export const getProduct = (id) => request('GET /products/{id}', 'GET', `/products/${id}`, { expectedStatus: 200 });

export function createPurchase(token, purchase) {
  const res = request('POST /purchases', 'POST', '/purchases', { body: purchase, token, expectedStatus: 201 });
  return json(res);
}

export const listPurchases = (token) => request('GET /purchases', 'GET', '/purchases', { token, expectedStatus: 200 });

export const getPurchase = (token, id) => request('GET /purchases/{id}', 'GET', `/purchases/${id}`, { token, expectedStatus: 200 });

// Operações cobertas (na ordem do Swagger) — usadas para montar thresholds e relatório
export const OPERACOES = [
  'GET /health',
  'POST /auth/register',
  'POST /auth/login',
  'GET /products',
  'POST /products',
  'GET /products/{id}',
  'POST /purchases',
  'GET /purchases',
  'GET /purchases/{id}',
];
