const { send } = require('../helpers/api');
const { expectResponseToMatchSchema } = require('../helpers/schema');

describe('Health — GET /health', () => {
  it('200 — resposta em conformidade com o schema Health', async function () {
    const res = await send({ method: 'GET', url: '/health' });
    expectResponseToMatchSchema(this, res, { path: '/health', method: 'GET', status: 200 });
  });

  // 503 só ocorre com a API degradada; provocá-lo exigiria derrubar/alterar o banco (fora do escopo)
  it.skip('503 — resposta em conformidade com o schema Health (requer API degradada)');
});
