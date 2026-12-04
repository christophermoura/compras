// Login reutilizável: devolve o token JWT de um usuário (com cache por email)
const { expect } = require('chai');
const { send } = require('./api');
const { USER, OTHER_USER } = require('./env');

const cache = new Map();

async function login({ email, password }) {
  if (cache.has(email)) return cache.get(email);
  const res = await send({ method: 'POST', url: '/auth/login', body: { email, password } });
  expect(res.status, `login de ${email} falhou: ${JSON.stringify(res.body)}`).to.equal(200);
  cache.set(email, res.body.token);
  return res.body.token;
}

module.exports = {
  login,
  loginAsUser: () => login(USER),
  loginAsOtherUser: () => login(OTHER_USER),
};
