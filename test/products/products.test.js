const { send } = require('../helpers/api');
const { loginAsUser } = require('../helpers/auth');
const { expectResponseToMatchSchema } = require('../helpers/schema');
const { fixture, uniqueSuffix } = require('../helpers/data');

const { create, ids } = fixture('products');

describe('Products', () => {
  let token;
  before(async () => { token = await loginAsUser(); });

  describe('GET /products', () => {
    const op = { path: '/products', method: 'GET' };

    it('200 — lista em conformidade com o schema array<Product>', async function () {
      const res = await send({ ...op, url: '/products' });
      expectResponseToMatchSchema(this, res, { ...op, status: 200 });
    });
  });

  describe('POST /products', () => {
    const op = { path: '/products', method: 'POST' };

    it('201 — produto criado em conformidade com o schema Product', async function () {
      const body = { ...create.valid, name: `${create.valid.name} ${uniqueSuffix()}` };
      const res = await send({ ...op, url: '/products', token, body });
      expectResponseToMatchSchema(this, res, { ...op, status: 201 });
    });

    it('400 — dados inválidos em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: '/products', token, body: create.invalid });
      expectResponseToMatchSchema(this, res, { ...op, status: 400 });
    });

    it('401 — sem token em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: '/products', body: create.withoutToken });
      expectResponseToMatchSchema(this, res, { ...op, status: 401 });
    });
  });

  describe('GET /products/{id}', () => {
    const op = { path: '/products/{id}', method: 'GET' };

    it('200 — produto em conformidade com o schema Product', async function () {
      const res = await send({ ...op, url: `/products/${ids.existing}` });
      expectResponseToMatchSchema(this, res, { ...op, status: 200 });
    });

    it('400 — id inválido em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: `/products/${ids.invalid}` });
      expectResponseToMatchSchema(this, res, { ...op, status: 400 });
    });

    it('404 — produto inexistente em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: `/products/${ids.nonexistent}` });
      expectResponseToMatchSchema(this, res, { ...op, status: 404 });
    });
  });
});
