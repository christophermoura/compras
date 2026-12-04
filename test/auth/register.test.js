const { send } = require('../helpers/api');
const { expectResponseToMatchSchema } = require('../helpers/schema');
const { fixture, uniqueSuffix } = require('../helpers/data');

const { register } = fixture('auth');
const op = { path: '/auth/register', method: 'POST' };

describe('Auth — POST /auth/register', () => {
  it('201 — usuário criado em conformidade com o schema User', async function () {
    const { name, emailPrefix, emailDomain, password } = register.valid;
    const body = { name, email: `${emailPrefix}.${uniqueSuffix()}@${emailDomain}`, password };
    const res = await send({ ...op, url: op.path, body });
    expectResponseToMatchSchema(this, res, { ...op, status: 201 });
  });

  it('400 — dados inválidos em conformidade com o schema Error', async function () {
    const res = await send({ ...op, url: op.path, body: register.missingFields });
    expectResponseToMatchSchema(this, res, { ...op, status: 400 });
  });

  it('409 — email já cadastrado em conformidade com o schema Error', async function () {
    const res = await send({ ...op, url: op.path, body: register.duplicated });
    expectResponseToMatchSchema(this, res, { ...op, status: 409 });
  });
});
