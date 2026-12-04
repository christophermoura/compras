const { send } = require('../helpers/api');
const { expectResponseToMatchSchema } = require('../helpers/schema');
const { fixture } = require('../helpers/data');
const { OTHER_USER, INVALID_PASSWORD } = require('../helpers/env');

const { login } = fixture('auth');
const op = { path: '/auth/login', method: 'POST' };

describe('Auth — POST /auth/login', () => {
  it('200 — login em conformidade com o schema LoginResponse', async function () {
    const res = await send({ ...op, url: op.path, body: OTHER_USER });
    expectResponseToMatchSchema(this, res, { ...op, status: 200 });
  });

  it('400 — dados inválidos em conformidade com o schema Error', async function () {
    const res = await send({ ...op, url: op.path, body: login.missingPassword });
    expectResponseToMatchSchema(this, res, { ...op, status: 400 });
  });

  it('401 — credenciais inválidas em conformidade com o schema Error', async function () {
    const res = await send({ ...op, url: op.path, body: { email: OTHER_USER.email, password: INVALID_PASSWORD } });
    expectResponseToMatchSchema(this, res, { ...op, status: 401 });
  });
});
