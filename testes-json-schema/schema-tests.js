// Testes de conformidade de JSON Schema da API de Compras contra src/docs/swagger.json
//
// Uso (com a API rodando):  npm run test:schema
// Variáveis opcionais: BASE_URL (padrão http://localhost:3000), REPORTS_DIR (padrão testes-json-schema/relatorios)
//
// Cada execução grava em <REPORTS_DIR>/AAAA/MM/AAAA-MM-DD_HH-mm-ss/: results.json, relatorio.md e relatorio.html,
// e atualiza <REPORTS_DIR>/index.html com o histórico agrupado por ano e mês.
const fs = require('fs');
const path = require('path');
const { loadSpec, createSpecTools } = require('./lib/spec');
const { pad } = require('./lib/theme');
const { writeReports } = require('./lib/write-reports');

const ROOT = path.join(__dirname, '..');
const SPEC_PATH = path.join(ROOT, 'src', 'docs', 'swagger.json');
const SEED_PATH = path.join(ROOT, 'src', 'database', 'seed.json');
const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const REPORTS_DIR = path.resolve(process.env.REPORTS_DIR || path.join(__dirname, 'relatorios'));

const spec = loadSpec(SPEC_PATH);
const tools = createSpecTools(spec);
const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));

// ---------- Validador (subconjunto OpenAPI 3.0 usado no Swagger) ----------
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
}
function validate(schema, value, p, errors, warnings) {
  schema = tools.deref(schema);
  if (!schema) return;
  if (schema.oneOf) {
    const matches = schema.oneOf.filter((s) => {
      const e = [];
      validate(s, value, p, e, []);
      return e.length === 0;
    }).length;
    if (matches !== 1) errors.push(`${p}: oneOf exige exatamente 1 schema válido, mas ${matches} corresponderam (valor: ${JSON.stringify(value).slice(0, 120)})`);
    return;
  }
  if (schema.type) {
    const t = typeOf(value);
    const ok = schema.type === 'number' ? (t === 'number' || t === 'integer') : t === schema.type;
    if (!ok) {
      if (value === null && schema.nullable) return;
      errors.push(`${p}: tipo esperado "${schema.type}", recebido "${t}" (valor: ${JSON.stringify(value)})`);
      return;
    }
  }
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${p}: valor ${JSON.stringify(value)} fora do enum [${schema.enum.join(', ')}]`);
  if (schema.format === 'date-time' && typeof value === 'string' && !DATE_TIME.test(value)) errors.push(`${p}: valor "${value}" não está no formato date-time`);
  if (schema.format === 'email' && typeof value === 'string' && !EMAIL.test(value)) errors.push(`${p}: valor "${value}" não está no formato email`);
  if (schema.type === 'object' || schema.properties) {
    if (typeOf(value) !== 'object') return;
    const props = schema.properties || {};
    for (const r of schema.required || []) if (!(r in value)) errors.push(`${p}: propriedade obrigatória "${r}" ausente`);
    for (const k of Object.keys(props)) {
      if (k in value) validate(props[k], value[k], `${p}.${k}`, errors, warnings);
      else if (!(schema.required || []).includes(k)) warnings.push(`${p}: propriedade documentada "${k}" não veio na resposta`);
    }
    for (const k of Object.keys(value)) {
      if (!(k in props)) {
        if (schema.additionalProperties === false) errors.push(`${p}: propriedade não permitida "${k}"`);
        else warnings.push(`${p}: propriedade "${k}" presente na resposta mas não documentada no schema`);
      }
    }
  }
  if (schema.type === 'array' && Array.isArray(value)) {
    if (schema.minItems != null && value.length < schema.minItems) errors.push(`${p}: array com ${value.length} itens, mínimo ${schema.minItems}`);
    value.forEach((item, i) => validate(schema.items, item, `${p}[${i}]`, errors, warnings));
  }
}

// ---------- HTTP ----------
async function call(method, url, { body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = undefined; }
  return { status: res.status, contentType: res.headers.get('content-type'), text, json };
}

// Tokens JWT não são gravados nos relatórios
const redact = (v) => JSON.parse(JSON.stringify(v, (k, x) =>
  (k === 'token' && typeof x === 'string' ? `${x.slice(0, 12)}…(token JWT omitido)` : x)));

const results = [];
async function test({ id, method, pathKey, url, status, body, token, tokenLabel }) {
  const schema = tools.responseSchema(pathKey, method, status);
  const res = await call(method, url, { body, token });
  const errors = [];
  const warnings = [];
  if (res.status !== status) errors.push(`Status code esperado ${status}, recebido ${res.status} (schema validado contra o status esperado)`);
  if (!res.contentType || !res.contentType.includes('application/json')) errors.push(`Content-Type esperado application/json, recebido "${res.contentType}"`);
  if (res.json === undefined) errors.push('Corpo da resposta não é um JSON válido');
  else validate(schema, res.json, '$', errors, warnings);
  const reqHeaders = {};
  if (body !== undefined) reqHeaders['Content-Type'] = 'application/json';
  if (token) reqHeaders.Authorization = `Bearer ${tokenLabel || '<token>'}`;
  results.push(redact({
    id, operation: `${method} ${pathKey}`, expectedStatus: status,
    request: { method, url: BASE + url, headers: reqHeaders, body },
    expectedSchema: tools.expand(schema),
    response: { status: res.status, contentType: res.contentType, body: res.json !== undefined ? res.json : res.text },
    errors, warnings, result: errors.length ? 'FALHOU' : 'PASSOU',
  }));
}

// Combinações documentadas que não podem ser provocadas pela API
const SKIPPED = [
  { operation: 'GET /health', status: 503, reason: 'Só ocorre com o banco em memória indisponível, situação que a API não permite provocar sem alteração de código. O schema é o mesmo do 200 (Health).' },
];

async function runTests() {
  // Dados de teste vêm de src/database/seed.json
  const [u1, u2] = seed.users; // u1 é dono das compras 1 e 2; u2 da compra 3
  const outOfStock = seed.products.findIndex((p) => p.stock === 0) + 1;
  const login = async (u) => (await call('POST', '/auth/login', { body: { email: u.email, password: u.password } })).json.token;
  const t1 = await login(u1);
  const t2 = await login(u2);
  const L1 = `<token ${u1.email}>`;
  const L2 = `<token ${u2.email}>`;
  const uniq = Date.now();

  await test({ id: 'CT01', method: 'GET', pathKey: '/health', url: '/health', status: 200 });

  await test({ id: 'CT02', method: 'POST', pathKey: '/auth/register', url: '/auth/register', status: 201, body: { name: 'Ana Costa', email: `ana.${uniq}@email.com`, password: '123456' } });
  await test({ id: 'CT03', method: 'POST', pathKey: '/auth/register', url: '/auth/register', status: 400, body: { name: 'A', email: 'email-invalido', password: '1' } });
  await test({ id: 'CT04', method: 'POST', pathKey: '/auth/register', url: '/auth/register', status: 409, body: { name: u1.name, email: u1.email, password: '123456' } });

  await test({ id: 'CT05', method: 'POST', pathKey: '/auth/login', url: '/auth/login', status: 200, body: { email: u1.email, password: u1.password } });
  await test({ id: 'CT06', method: 'POST', pathKey: '/auth/login', url: '/auth/login', status: 400, body: { email: u1.email } });
  await test({ id: 'CT07', method: 'POST', pathKey: '/auth/login', url: '/auth/login', status: 401, body: { email: u1.email, password: 'senhaerrada' } });

  await test({ id: 'CT08', method: 'GET', pathKey: '/products', url: '/products', status: 200 });

  await test({ id: 'CT09', method: 'POST', pathKey: '/products', url: '/products', status: 201, token: t1, tokenLabel: L1, body: { name: 'Cadeira Gamer', description: 'Cadeira ergonômica reclinável', price: 1299.9, stock: 5 } });
  await test({ id: 'CT10', method: 'POST', pathKey: '/products', url: '/products', status: 400, token: t1, tokenLabel: L1, body: { name: '', price: -1, stock: 'abc' } });
  await test({ id: 'CT11', method: 'POST', pathKey: '/products', url: '/products', status: 401, body: { name: 'Cadeira Gamer', price: 1299.9, stock: 5 } });

  await test({ id: 'CT12', method: 'GET', pathKey: '/products/{id}', url: '/products/1', status: 200 });
  await test({ id: 'CT13', method: 'GET', pathKey: '/products/{id}', url: '/products/abc', status: 400 });
  await test({ id: 'CT14', method: 'GET', pathKey: '/products/{id}', url: '/products/9999', status: 404 });

  await test({ id: 'CT15', method: 'POST', pathKey: '/purchases', url: '/purchases', status: 201, token: t1, tokenLabel: L1, body: { items: [{ productId: 2, quantity: 2 }, { productId: 3, quantity: 1 }], paymentMethod: 'pix' } });
  await test({ id: 'CT16', method: 'POST', pathKey: '/purchases', url: '/purchases', status: 400, token: t1, tokenLabel: L1, body: { items: [], paymentMethod: 'dinheiro' } });
  await test({ id: 'CT17', method: 'POST', pathKey: '/purchases', url: '/purchases', status: 401, token: 'token.invalido.123', tokenLabel: 'token.invalido.123', body: { items: [{ productId: 2, quantity: 1 }], paymentMethod: 'pix' } });
  await test({ id: 'CT18', method: 'POST', pathKey: '/purchases', url: '/purchases', status: 404, token: t1, tokenLabel: L1, body: { items: [{ productId: 9999, quantity: 1 }], paymentMethod: 'pix' } });
  await test({ id: 'CT19', method: 'POST', pathKey: '/purchases', url: '/purchases', status: 422, token: t1, tokenLabel: L1, body: { items: [{ productId: outOfStock, quantity: 1 }], paymentMethod: 'pix' } });

  await test({ id: 'CT20', method: 'GET', pathKey: '/purchases', url: '/purchases', status: 200, token: t1, tokenLabel: L1 });
  await test({ id: 'CT21', method: 'GET', pathKey: '/purchases', url: '/purchases', status: 401 });

  await test({ id: 'CT22', method: 'GET', pathKey: '/purchases/{id}', url: '/purchases/1', status: 200, token: t1, tokenLabel: L1 });
  await test({ id: 'CT23', method: 'GET', pathKey: '/purchases/{id}', url: '/purchases/abc', status: 400, token: t1, tokenLabel: L1 });
  await test({ id: 'CT24', method: 'GET', pathKey: '/purchases/{id}', url: '/purchases/1', status: 401 });
  await test({ id: 'CT25', method: 'GET', pathKey: '/purchases/{id}', url: '/purchases/1', status: 403, token: t2, tokenLabel: L2 });
  await test({ id: 'CT26', method: 'GET', pathKey: '/purchases/{id}', url: '/purchases/9999', status: 404, token: t1, tokenLabel: L1 });

  return results;
}

async function main() {
  const startedAt = new Date();
  await runTests();
  const run = {
    meta: {
      startedAt: startedAt.toISOString(),
      finishedAt: new Date().toISOString(),
      baseUrl: BASE,
      spec: 'src/docs/swagger.json',
      operations: tools.operations(),
      specNotes: tools.notes(),
      skipped: SKIPPED,
    },
    results,
  };

  const d = startedAt;
  const dir = path.join(REPORTS_DIR, String(d.getFullYear()), pad(d.getMonth() + 1),
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`);
  writeReports(run, dir, REPORTS_DIR);

  for (const r of results) {
    console.log(`${r.id} ${r.operation} [${r.expectedStatus}] -> ${r.response.status} ${r.result}`);
    r.errors.forEach((e) => console.log(`   ERRO: ${e}`));
    r.warnings.forEach((w) => console.log(`   AVISO: ${w}`));
  }
  const failed = results.filter((r) => r.errors.length).length;
  console.log(`\n${results.length - failed}/${results.length} passaram. Relatório: ${path.relative(ROOT, path.join(dir, 'relatorio.html'))}`);
  console.log(`Histórico: ${path.relative(ROOT, path.join(REPORTS_DIR, 'index.html'))}`);
  process.exitCode = failed ? 1 : 0;
}

if (require.main === module) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
