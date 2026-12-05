const { send } = require('../helpers/api');
const { expectResponseToMatchSchema } = require('../helpers/schema');
const { fixture } = require('../helpers/data');
const { app, withCollection } = require('../helpers/inProcessApp');

const { unavailableDatabase } = fixture('health');
const op = { path: '/health', method: 'GET' };

describe('Health — GET /health', () => {
  it('200 — resposta em conformidade com o schema Health', async function () {
    const res = await send({ ...op, url: '/health' });
    expectResponseToMatchSchema(this, res, { ...op, status: 200 });
  });

  // O 503 depende do banco em memória indisponível, o que não pode ser provocado via HTTP.
  // Estes testes carregam a API dentro do processo (helpers/inProcessApp) e corrompem uma
  // coleção do banco temporariamente; ela é restaurada ao final de cada teste.
  describe('banco em memória indisponível (API em processo)', () => {
    it('503 — coleção corrompida (não é array) em conformidade com o schema Health', async function () {
      const { collection, value } = unavailableDatabase.corruptedCollection;
      const res = await withCollection(collection, value, () => send({ ...op, url: '/health', target: app }));
      expectResponseToMatchSchema(this, res, { ...op, status: 503 });
    });

    it('503 — coleção ausente (null) em conformidade com o schema Health', async function () {
      const { collection, value } = unavailableDatabase.missingCollection;
      const res = await withCollection(collection, value, () => send({ ...op, url: '/health', target: app }));
      expectResponseToMatchSchema(this, res, { ...op, status: 503 });
    });
  });
});
