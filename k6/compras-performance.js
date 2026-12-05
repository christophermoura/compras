// Teste de performance da API de Compras: fluxo principal (2xx) de cada operação do Swagger.
// Execução: npm run test:performance
import { fail } from 'k6';
import { env } from './helpers/env.js';
import * as api from './helpers/api.js';
import { buildSummary } from './helpers/report.js';

const carga = JSON.parse(open('./data/carga.json'));
const massa = JSON.parse(open('./data/massa.json'));

// Thresholds avaliados por operação (tag `operacao`)
const thresholds = {};
for (const op of api.OPERACOES) {
  thresholds[`http_req_duration{operacao:${op}}`] = [`p(95)<${carga.thresholds.p95Ms}`];
  thresholds[`http_req_failed{operacao:${op}}`] = [`rate<${carga.thresholds.maxFailRate}`];
  // Só para expor a vazão por operação no resumo (sempre passa se a operação foi exercitada)
  thresholds[`http_reqs{operacao:${op}}`] = ['count>0'];
}

export const options = {
  scenarios: {
    fluxo_principal: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: carga.stages.map(({ duration, target }) => ({ duration, target })),
      gracefulRampDown: '5s',
    },
  },
  thresholds,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
};

// Prepara os dados: produto com estoque suficiente para todas as compras da execução
export function setup() {
  const token = api.login(env.USER, { setup: true });
  if (!token) fail(`setup: não foi possível autenticar ${env.USER.email}`);
  const product = api.createProduct(token, massa.stockProduct, { setup: true });
  if (!product || !product.id) fail('setup: não foi possível criar o produto de estoque');
  return { stockProductId: product.id };
}

// Cada iteração de um usuário virtual percorre o fluxo principal das 9 operações.
// Cada iteração usa um usuário novo, para que GET /purchases liste só as compras dele.
export default function ({ stockProductId }) {
  api.health();

  const unique = `${__VU}.${__ITER}.${Date.now()}`;
  const user = {
    name: `${massa.newUser.namePrefix} ${unique}`,
    email: `vu.${unique}@${massa.newUser.emailDomain}`,
    password: env.NEW_USER_PASSWORD,
  };
  api.register(user);

  const token = api.login(user);
  if (!token) return; // falha já registrada pelo check/métricas de POST /auth/login

  api.listProducts();

  const product = api.createProduct(token, { ...massa.newProduct, name: `${massa.newProduct.namePrefix} ${unique}` });
  api.getProduct(product && product.id ? product.id : stockProductId);

  const purchase = api.createPurchase(token, {
    items: [{ productId: stockProductId, quantity: massa.purchase.quantity }],
    paymentMethod: massa.purchase.paymentMethod,
  });

  api.listPurchases(token);
  if (purchase && purchase.id) api.getPurchase(token, purchase.id);
}

export function handleSummary(data) {
  return buildSummary(data, { carga, operacoes: api.OPERACOES, baseUrl: env.BASE_URL });
}
