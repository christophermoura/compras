// Leitura das massas de dados (test/fixtures/*.json) e geração de dados únicos
const path = require('path');
const fs = require('fs');

const fixture = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', `${name}.json`), 'utf8'));
const uniqueSuffix = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;

module.exports = { fixture, uniqueSuffix };
