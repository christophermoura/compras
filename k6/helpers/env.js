// Lê o .env da raiz do projeto (o k6 não carrega .env sozinho).
// Variáveis passadas com `k6 run -e NOME=valor` têm prioridade sobre o arquivo.
function parseEnv(text) {
  const vars = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    vars[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return vars;
}

let fileVars = {};
try {
  fileVars = parseEnv(open('../../.env'));
} catch (e) {
  // Sem .env (ex.: pipeline): usa apenas as variáveis passadas com -e
}

const get = (name) => __ENV[name] || fileVars[name];

const REQUIRED = ['BASE_URL', 'USER_EMAIL', 'USER_PASSWORD', 'PERF_NEW_USER_PASSWORD'];
const missing = REQUIRED.filter((n) => !get(n));
if (missing.length) throw new Error(`Variáveis ausentes no .env: ${missing.join(', ')}`);

export const env = {
  BASE_URL: get('BASE_URL'),
  USER: { email: get('USER_EMAIL'), password: get('USER_PASSWORD') },
  NEW_USER_PASSWORD: get('PERF_NEW_USER_PASSWORD'),
};
