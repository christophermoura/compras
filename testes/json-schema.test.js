// Testes de conformidade das respostas da API de Compras com o JSON Schema do Swagger.
// Uma verificação por combinação operação (verbo + endpoint) × status code documentado.
// Uso: node testes/json-schema.test.js   (API em http://localhost:3000 ou BASE_URL)
// Gera: relatórios/relatorio.html
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/docs/swagger.json'), 'utf8'));
const OUT = path.join(ROOT, 'relatórios', 'relatorio.html');

// ---------- Swagger: resolução de $ref ----------
const getRef = (ref) => ref.replace(/^#\//, '').split('/').reduce((o, k) => o[k], spec);
const deref = (n) => { while (n && n.$ref) n = getRef(n.$ref); return n; };
const expand = (n) => {
  if (Array.isArray(n)) return n.map(expand);
  if (!n || typeof n !== 'object') return n;
  if (n.$ref) return expand(getRef(n.$ref));
  return Object.fromEntries(Object.entries(n).map(([k, v]) => [k, expand(v)]));
};
const schemaFor = (p, m, s) => {
  const op = spec.paths[p] && spec.paths[p][m.toLowerCase()];
  const resp = op && deref(op.responses[String(s)]);
  return resp && resp.content && resp.content['application/json'] ? expand(resp.content['application/json'].schema) : null;
};

// ---------- Validador JSON Schema (subconjunto usado pelo Swagger) ----------
const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(schema, value, at = '$', errors = [], warnings = []) {
  if (!schema) return { errors, warnings };
  if (value === null && schema.nullable) return { errors, warnings };
  if (schema.oneOf) {
    const ok = schema.oneOf.filter((s) => validate(s, value).errors.length === 0).length;
    if (ok !== 1) errors.push(`${at}: deve corresponder a exatamente 1 alternativa de oneOf, corresponde a ${ok}`);
  }
  if (schema.type) {
    const t = typeOf(value);
    const okType = t === schema.type || (schema.type === 'number' && t === 'integer');
    if (!okType) { errors.push(`${at}: tipo esperado "${schema.type}", recebido "${t}" (${JSON.stringify(value)})`); return { errors, warnings }; }
  }
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${at}: valor ${JSON.stringify(value)} fora do enum [${schema.enum.join(', ')}]`);
  if (typeof value === 'string') {
    if (schema.format === 'date-time' && !DATE_TIME.test(value)) errors.push(`${at}: "${value}" não é date-time válido`);
    if (schema.format === 'email' && !EMAIL.test(value)) errors.push(`${at}: "${value}" não é email válido`);
    if (schema.minLength != null && value.length < schema.minLength) errors.push(`${at}: tamanho mínimo ${schema.minLength}`);
  }
  if (typeof value === 'number' && schema.minimum != null && value < schema.minimum) errors.push(`${at}: valor ${value} menor que o mínimo ${schema.minimum}`);
  if (Array.isArray(value)) {
    if (schema.minItems != null && value.length < schema.minItems) errors.push(`${at}: mínimo de ${schema.minItems} itens`);
    if (schema.items) value.forEach((v, i) => validate(schema.items, v, `${at}[${i}]`, errors, warnings));
  }
  if (typeOf(value) === 'object') {
    for (const r of schema.required || []) if (!(r in value)) errors.push(`${at}: propriedade obrigatória "${r}" ausente`);
    const props = schema.properties || {};
    for (const [k, v] of Object.entries(value)) {
      if (props[k]) validate(props[k], v, `${at}.${k}`, errors, warnings);
      else if (schema.properties && schema.additionalProperties === undefined) warnings.push(`${at}.${k}: propriedade não documentada no schema`);
      else if (schema.additionalProperties === false) errors.push(`${at}.${k}: propriedade adicional não permitida`);
    }
    if (schema.properties) {
      const missing = Object.keys(props).filter((k) => !(k in value));
      if (missing.length) warnings.push(`${at}: propriedades do schema ausentes na resposta (não obrigatórias): ${missing.join(', ')}`);
    }
  }
  return { errors, warnings };
}

// ---------- HTTP ----------
async function request(method, url, { body, token, raw } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE_URL + url, { method, headers, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = undefined; }
  return {
    req: { method, url: BASE_URL + url, headers: token ? { ...headers, Authorization: 'Bearer <token omitido>' } : headers, body },
    status: res.status, contentType: res.headers.get('content-type'), text, json,
  };
}

// ---------- Casos de teste ----------
const results = [];
async function check(id, method, p, status, call, note = '') {
  const schema = schemaFor(p, method, status);
  const r = await call();
  const errors = [];
  let warnings = [];
  if (r.status !== status) errors.push(`Status esperado ${status}, recebido ${r.status} — o schema validado abaixo é o do status ${status}`);
  if (!/application\/json/.test(r.contentType || '')) errors.push(`Content-Type esperado application/json, recebido "${r.contentType}"`);
  if (r.json === undefined) errors.push('Corpo da resposta não é JSON válido');
  else {
    const v = validate(schema, r.json);
    errors.push(...v.errors);
    warnings = v.warnings;
  }
  results.push({ id, method, path: p, status, note, schema, req: r.req, httpStatus: r.status, contentType: r.contentType, text: r.text, json: r.json, errors, warnings, result: errors.length ? 'FALHOU' : 'PASSOU' });
  console.log(`${errors.length ? '✗' : '✓'} ${id} ${method} ${p} ${status}${errors.length ? ' — ' + errors.join(' | ') : ''}`);
}

function skip(id, method, p, status, reason) {
  results.push({ id, method, path: p, status, schema: schemaFor(p, method, status), skipped: reason, errors: [], warnings: [], result: 'NÃO EXECUTADO' });
  console.log(`- ${id} ${method} ${p} ${status} — não executado: ${reason}`);
}

(async () => {
  const login = async (email) => (await request('POST', '/auth/login', { body: { email, password: '123456' } })).json.token;
  const julio = await login('julio@email.com'); // seed: compras 1 e 2 pertencem ao usuário 1; compra 3 ao usuário 2
  const unique = Date.now();

  // /health
  await check('CT01', 'GET', '/health', 200, () => request('GET', '/health'));
  skip('CT02', 'GET', '/health', 503, 'Status só ocorre com a API degradada; reproduzi-lo exigiria derrubar/alterar o banco, o que está fora do escopo (apenas verificação de schema).');

  // /auth/register
  await check('CT03', 'POST', '/auth/register', 201, () => request('POST', '/auth/register', { body: { name: 'Teste Schema', email: `schema.${unique}@email.com`, password: '123456' } }));
  await check('CT04', 'POST', '/auth/register', 400, () => request('POST', '/auth/register', { body: { email: `semnome.${unique}@email.com` } }));
  await check('CT05', 'POST', '/auth/register', 409, () => request('POST', '/auth/register', { body: { name: 'Julio de Lima', email: 'julio@email.com', password: '123456' } }));

  // /auth/login
  await check('CT06', 'POST', '/auth/login', 200, () => request('POST', '/auth/login', { body: { email: 'maria@email.com', password: '123456' } }));
  await check('CT07', 'POST', '/auth/login', 400, () => request('POST', '/auth/login', { body: { email: 'maria@email.com' } }));
  await check('CT08', 'POST', '/auth/login', 401, () => request('POST', '/auth/login', { body: { email: 'maria@email.com', password: 'senha-errada' } }));

  // /products
  await check('CT09', 'GET', '/products', 200, () => request('GET', '/products'));
  await check('CT10', 'POST', '/products', 201, () => request('POST', '/products', { token: julio, body: { name: `Cadeira Gamer ${unique}`, description: 'Cadeira ergonômica reclinável', price: 1299.9, stock: 5 } }));
  await check('CT11', 'POST', '/products', 400, () => request('POST', '/products', { token: julio, body: { description: 'sem nome, preço e estoque' } }));
  await check('CT12', 'POST', '/products', 401, () => request('POST', '/products', { body: { name: 'Sem token', price: 10, stock: 1 } }));

  // /products/{id}
  await check('CT13', 'GET', '/products/{id}', 200, () => request('GET', '/products/1'));
  await check('CT14', 'GET', '/products/{id}', 400, () => request('GET', '/products/abc'));
  await check('CT15', 'GET', '/products/{id}', 404, () => request('GET', '/products/999999'));

  // /purchases (POST)
  await check('CT16', 'POST', '/purchases', 201, () => request('POST', '/purchases', { token: julio, body: { items: [{ productId: 2, quantity: 1 }, { productId: 3, quantity: 1 }], paymentMethod: 'pix' } }));
  await check('CT17', 'POST', '/purchases', 400, () => request('POST', '/purchases', { token: julio, body: { items: [], paymentMethod: 'pix' } }));
  await check('CT18', 'POST', '/purchases', 401, () => request('POST', '/purchases', { body: { items: [{ productId: 2, quantity: 1 }], paymentMethod: 'pix' } }));
  await check('CT19', 'POST', '/purchases', 404, () => request('POST', '/purchases', { token: julio, body: { items: [{ productId: 999999, quantity: 1 }], paymentMethod: 'pix' } }));
  await check('CT20', 'POST', '/purchases', 422, () => request('POST', '/purchases', { token: julio, body: { items: [{ productId: 6, quantity: 1 }], paymentMethod: 'pix' } }));

  // /purchases (GET)
  await check('CT21', 'GET', '/purchases', 200, () => request('GET', '/purchases', { token: julio }));
  await check('CT22', 'GET', '/purchases', 401, () => request('GET', '/purchases'));

  // /purchases/{id}
  await check('CT23', 'GET', '/purchases/{id}', 200, () => request('GET', '/purchases/1', { token: julio }));
  await check('CT24', 'GET', '/purchases/{id}', 400, () => request('GET', '/purchases/abc', { token: julio }));
  await check('CT25', 'GET', '/purchases/{id}', 401, () => request('GET', '/purchases/1'));
  await check('CT26', 'GET', '/purchases/{id}', 403, () => request('GET', '/purchases/3', { token: julio }));
  await check('CT27', 'GET', '/purchases/{id}', 404, () => request('GET', '/purchases/999999', { token: julio }));

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, renderHtml(results));
  const fail = results.filter((r) => r.result === 'FALHOU').length;
  console.log(`\n${results.length} verificações | ${results.filter((r) => r.result === 'PASSOU').length} passaram | ${fail} falharam | ${results.filter((r) => r.skipped).length} não executadas`);
  console.log(`Relatório: ${OUT}`);
  process.exitCode = fail ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(2); });

// ---------- Relatório HTML ----------
// Mascara segredos (token, senha) antes de gravar no relatório
const mask = (v) => (Array.isArray(v) ? v.map(mask)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ['token', 'password'].includes(k) && typeof x === 'string' ? '<omitido>' : mask(x)]))
  : v);

function renderHtml(rs) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const pre = (v) => `<pre>${esc(typeof v === 'string' ? v : JSON.stringify(v, null, 2))}</pre>`;
  const count = (k) => rs.filter((r) => r.result === k).length;
  const cls = (r) => (r.result === 'PASSOU' ? 'ok' : r.result === 'FALHOU' ? 'fail' : 'skip');
  const cards = rs.map((r) => `
  <section class="card ${cls(r)}" id="${r.id}">
    <h3>${r.id} — <b>${r.method}</b> ${esc(r.path)} → ${r.status} <span class="badge ${cls(r)}">${r.result}</span></h3>
    ${r.skipped ? `<p class="muted"><b>Motivo:</b> ${esc(r.skipped)}</p>` : ''}
    <div class="grid">
      <div><h4>1) Requisição enviada</h4>${r.skipped ? '<p class="muted">Não enviada.</p>' : pre(`${r.req.method} ${r.req.url}\n${Object.entries(r.req.headers).map(([k, v]) => `${k}: ${v}`).join('\n')}${r.req.body !== undefined ? '\n\n' + JSON.stringify(mask(r.req.body), null, 2) : ''}`)}</div>
      <div><h4>2) JSON Schema esperado (status ${r.status})</h4>${pre(r.schema)}</div>
      <div><h4>3) JSON recebido no corpo ${r.skipped ? '' : `(status ${r.httpStatus})`}</h4>${r.skipped ? '<p class="muted">—</p>' : pre(r.json !== undefined ? mask(r.json) : r.text)}</div>
      <div><h4>4) Possíveis erros identificados</h4>
        ${r.errors.length ? `<ul class="errs">${r.errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : `<p class="muted">${r.skipped ? 'Não avaliado.' : 'Nenhuma violação do schema.'}</p>`}
        ${r.warnings.length ? `<p><b>Observações (não violam o schema):</b></p><ul class="warns">${r.warnings.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
      </div>
    </div>
  </section>`).join('');
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório — Conformidade com JSON Schema — API de Compras</title>
<style>
body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:0;padding:32px;background:#f6f7f9;color:#1d2330}
h1{margin:0 0 4px}.muted{color:#6b7280}
.summary{display:flex;gap:12px;margin:20px 0}.tile{background:#fff;border-radius:10px;padding:14px 20px;box-shadow:0 1px 2px #0001;min-width:120px}.tile b{font-size:26px;display:block}
table{border-collapse:collapse;background:#fff;width:100%;border-radius:10px;overflow:hidden;box-shadow:0 1px 2px #0001}
th,td{padding:8px 12px;border-bottom:1px solid #eceef2;text-align:left;font-size:14px}th{background:#eef0f4}
.badge{font-size:12px;padding:2px 8px;border-radius:999px;font-weight:600;color:#fff}.badge.ok{background:#15803d}.badge.fail{background:#b91c1c}.badge.skip{background:#6b7280}
.card{background:#fff;border-radius:10px;padding:16px 20px;margin:18px 0;box-shadow:0 1px 2px #0001;border-left:5px solid #15803d}.card.fail{border-left-color:#b91c1c}.card.skip{border-left-color:#9ca3af}
.card h3{margin:0 0 10px;font-size:16px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}h4{margin:6px 0;font-size:13px;text-transform:uppercase;color:#4b5563}
pre{background:#0f172a;color:#e2e8f0;padding:10px;border-radius:6px;font-size:12px;overflow:auto;max-height:360px;margin:0}
@media(max-width:900px){.grid{grid-template-columns:1fr}.summary{flex-wrap:wrap}}.errs li{color:#b91c1c}.warns li{color:#92400e}
</style></head><body>
<h1>Conformidade das respostas com o JSON Schema</h1>
<p class="muted">API de Compras · ${esc(BASE_URL)} · Swagger: src/docs/swagger.json · Executado em ${new Date().toLocaleString('pt-BR')}</p>
<div class="summary"><div class="tile"><b>${rs.length}</b>verificações</div><div class="tile"><b style="color:#15803d">${count('PASSOU')}</b>passaram</div><div class="tile"><b style="color:#b91c1c">${count('FALHOU')}</b>falharam</div><div class="tile"><b style="color:#6b7280">${count('NÃO EXECUTADO')}</b>não executadas</div></div>
<p class="muted">Escopo: uma verificação por combinação operação (verbo + endpoint) × status code documentado no Swagger. Apenas conformidade de schema; nenhuma outra técnica de teste aplicada. "Observações" listam propriedades não documentadas ou ausentes que o schema permite (sem <code>required</code>/<code>additionalProperties</code>), e não contam como falha.</p>
<section class="card skip"><h3>Possíveis problemas no próprio JSON Schema do Swagger</h3><ul class="warns">
<li>Nenhum schema de resposta (Error, Health, User, LoginResponse, Product, Purchase, PurchaseItem) declara <code>required</code>: um corpo <code>{}</code> seria aceito como válido, então a ausência de campos essenciais (ex.: <code>token</code> no login, <code>id</code> no produto) não seria detectada.</li>
<li>Nenhum schema declara <code>additionalProperties: false</code>: campos extras indevidos (ex.: <code>password</code> em User) também não seriam detectados.</li>
<li><code>Error.details</code> usa <code>oneOf</code> com duas alternativas do tipo array; um array vazio (<code>[]</code>) satisfaz ambas e, portanto, viola o <code>oneOf</code>. Nesta execução isso não ocorreu.</li>
<li>O status 503 de <code>GET /health</code> não pôde ser verificado sem degradar a API (CT02).</li>
</ul></section>
<table><thead><tr><th>ID</th><th>Operação</th><th>Status esperado</th><th>Status recebido</th><th>Resultado</th><th>Erros</th><th>Observações</th></tr></thead><tbody>
${rs.map((r) => `<tr><td><a href="#${r.id}">${r.id}</a></td><td><b>${r.method}</b> ${esc(r.path)}</td><td>${r.status}</td><td>${r.skipped ? '—' : r.httpStatus}</td><td><span class="badge ${cls(r)}">${r.result}</span></td><td>${r.errors.length}</td><td>${r.warnings.length}</td></tr>`).join('')}
</tbody></table>
${cards}
</body></html>`;
}
