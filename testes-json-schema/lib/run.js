// Funções comuns sobre uma execução (results.json): normalização, estados e resumo
const fs = require('fs');

// Execuções antigas eram só um array de resultados; as novas são { meta, results }
function normalizeRun(data, fallbackDate) {
  if (Array.isArray(data)) {
    return { meta: { startedAt: (fallbackDate || new Date()).toISOString(), baseUrl: 'http://localhost:3000', operations: [], specNotes: [], skipped: [] }, results: data };
  }
  return data;
}

function readRun(file) {
  return normalizeRun(JSON.parse(fs.readFileSync(file, 'utf8')), fs.statSync(file).mtime);
}

const state = (t) => (t.skipped ? 'skip' : t.errors.length ? 'fail' : t.warnings.length ? 'warn' : 'pass');
const LABEL = { pass: 'Passou', warn: 'Passou, com aviso', fail: 'Falhou', skip: 'Não executado' };

function summarize(run) {
  const r = run.results;
  const failed = r.filter((t) => t.errors.length).length;
  const skipped = (run.meta.skipped || []).length;
  return {
    documented: r.length + skipped,
    executed: r.length,
    passed: r.length - failed,
    failed,
    warned: r.filter((t) => t.warnings.length).length,
    skipped,
  };
}

function headline(s) {
  return s.failed === 0
    ? `Todas as ${s.executed} respostas testadas seguem o Swagger`
    : `${s.failed} de ${s.executed} respostas violam o Swagger`;
}

// Agrupa avisos iguais (mesma mensagem) para listar uma vez só
function groupedWarnings(run) {
  const map = new Map();
  for (const t of run.results) {
    for (const w of t.warnings) {
      if (!map.has(w)) map.set(w, []);
      map.get(w).push(t.id);
    }
  }
  return [...map.entries()].map(([message, ids]) => ({ message, ids }));
}

module.exports = { normalizeRun, readRun, state, LABEL, summarize, headline, groupedWarnings };
