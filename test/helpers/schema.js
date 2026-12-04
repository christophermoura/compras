// Asserções de conformidade da resposta com o JSON Schema do Swagger
const path = require('path');
const { expect } = require('chai');
const addContext = require('mochawesome/addContext');
const { loadSpec, createSpecTools, validate } = require('./schema-validator');
const { ROOT, SWAGGER_PATH } = require('./env');

const spec = createSpecTools(loadSpec(path.join(ROOT, SWAGGER_PATH)));

// Mascara segredos (token, senha) antes de anexar ao relatório
const SECRET_KEYS = ['token', 'password'];
const mask = (v) => (Array.isArray(v) ? v.map(mask)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, SECRET_KEYS.includes(k) && typeof x === 'string' ? '<omitido>' : mask(x)]))
  : v);

/**
 * Verifica status, Content-Type e o corpo contra o schema documentado para (path, method, status).
 * `ctx` é o `this` do teste Mocha: anexa requisição, schema e resposta ao relatório Mochawesome.
 */
function expectResponseToMatchSchema(ctx, res, { path: p, method, status }) {
  const schema = spec.schemaFor(p, method, status);
  const { errors, warnings } = schema ? validate(schema, res.body) : { errors: [], warnings: [] };

  if (ctx) {
    addContext(ctx, { title: '1) Requisição enviada', value: mask(res.sent) });
    addContext(ctx, { title: `2) JSON Schema esperado (${method} ${p} → ${status})`, value: schema });
    addContext(ctx, { title: `3) Corpo da resposta (status ${res.status})`, value: mask(res.body) });
    addContext(ctx, { title: '4) Possíveis erros identificados', value: errors.length ? errors : 'Nenhum' });
    if (warnings.length) addContext(ctx, { title: 'Observações (não violam o schema)', value: warnings });
  }

  expect(schema, `Swagger não documenta schema para ${method} ${p} → ${status}`).to.be.an('object');
  expect(res.status, `status inesperado; corpo: ${JSON.stringify(res.body)}`).to.equal(status);
  expect(res.headers['content-type']).to.match(/application\/json/);
  expect(errors, `corpo fora do JSON Schema:\n- ${errors.join('\n- ')}`).to.be.an('array').that.is.empty;
}

module.exports = { expectResponseToMatchSchema, spec };
