const { send } = require('../helpers/api');
const { loginAsUser } = require('../helpers/auth');
const { expectResponseToMatchSchema } = require('../helpers/schema');
const { fixture } = require('../helpers/data');

const { create, ids } = fixture('purchases');

describe('Purchases', () => {
  let token;
  before(async () => { token = await loginAsUser(); });

  describe('POST /purchases', () => {
    const op = { path: '/purchases', method: 'POST' };

    it('201 — compra realizada em conformidade com o schema Purchase', async function () {
      const res = await send({ ...op, url: '/purchases', token, body: create.valid });
      expectResponseToMatchSchema(this, res, { ...op, status: 201 });
    });

    it('400 — dados inválidos em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: '/purchases', token, body: create.emptyItems });
      expectResponseToMatchSchema(this, res, { ...op, status: 400 });
    });

    it('401 — sem token em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: '/purchases', body: create.valid });
      expectResponseToMatchSchema(this, res, { ...op, status: 401 });
    });

    it('404 — produto inexistente em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: '/purchases', token, body: create.nonexistentProduct });
      expectResponseToMatchSchema(this, res, { ...op, status: 404 });
    });

    it('422 — estoque insuficiente em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: '/purchases', token, body: create.outOfStock });
      expectResponseToMatchSchema(this, res, { ...op, status: 422 });
    });
  });

  describe('GET /purchases', () => {
    const op = { path: '/purchases', method: 'GET' };

    it('200 — lista em conformidade com o schema array<Purchase>', async function () {
      const res = await send({ ...op, url: '/purchases', token });
      expectResponseToMatchSchema(this, res, { ...op, status: 200 });
    });

    it('401 — sem token em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: '/purchases' });
      expectResponseToMatchSchema(this, res, { ...op, status: 401 });
    });
  });

  describe('GET /purchases/{id}', () => {
    const op = { path: '/purchases/{id}', method: 'GET' };

    it('200 — compra própria em conformidade com o schema Purchase', async function () {
      const res = await send({ ...op, url: `/purchases/${ids.ownPurchase}`, token });
      expectResponseToMatchSchema(this, res, { ...op, status: 200 });
    });

    it('400 — id inválido em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: `/purchases/${ids.invalid}`, token });
      expectResponseToMatchSchema(this, res, { ...op, status: 400 });
    });

    it('401 — sem token em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: `/purchases/${ids.ownPurchase}` });
      expectResponseToMatchSchema(this, res, { ...op, status: 401 });
    });

    it('403 — compra de outro usuário em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: `/purchases/${ids.otherUserPurchase}`, token });
      expectResponseToMatchSchema(this, res, { ...op, status: 403 });
    });

    it('404 — compra inexistente em conformidade com o schema Error', async function () {
      const res = await send({ ...op, url: `/purchases/${ids.nonexistent}`, token });
      expectResponseToMatchSchema(this, res, { ...op, status: 404 });
    });
  });
});
