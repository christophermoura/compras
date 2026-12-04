// Índice do histórico de relatórios, agrupado por ano e mês
// Uso avulso: node testes-json-schema/lib/report-index.js [pasta-de-relatorios]
const fs = require('fs');
const path = require('path');
const { FONTS, BASE_CSS, esc, MONTHS, fmtDate, fmtTime } = require('./theme');
const { readRun, state, summarize, LABEL } = require('./run');

const isDir = (p) => fs.existsSync(p) && fs.statSync(p).isDirectory();
const sub = (p) => (isDir(p) ? fs.readdirSync(p).filter((n) => isDir(path.join(p, n))).sort().reverse() : []);

function collect(reportsDir) {
  const years = [];
  for (const y of sub(reportsDir).filter((n) => /^\d{4}$/.test(n))) {
    const months = [];
    for (const m of sub(path.join(reportsDir, y)).filter((n) => /^\d{2}$/.test(n))) {
      const runs = sub(path.join(reportsDir, y, m))
        .filter((r) => fs.existsSync(path.join(reportsDir, y, m, r, 'results.json')))
        .map((r) => {
          const run = readRun(path.join(reportsDir, y, m, r, 'results.json'));
          return { href: `${y}/${m}/${r}`, run, s: summarize(run), d: new Date(run.meta.startedAt) };
        })
        .sort((a, b) => b.d - a.d);
      if (runs.length) months.push({ m: Number(m), runs });
    }
    if (months.length) years.push({ y, months });
  }
  return years;
}

const CSS = `
.top{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:32px;align-items:end}
.year{margin-bottom:40px}
.year>h2{display:flex;align-items:baseline;gap:12px;border-bottom:3px solid var(--primary);padding-bottom:10px}
.year>h2 span{font:500 15px Inter,sans-serif;color:var(--mute);letter-spacing:0}
.month{display:grid;grid-template-columns:11em minmax(0,1fr);gap:24px;padding:18px 0;border-bottom:1px solid var(--rule)}
.month h3{font-size:22px;text-transform:capitalize}
.month h3 small{display:block;font:400 14px Inter,sans-serif;color:var(--mute);margin-top:4px;text-transform:none}
.runs{list-style:none;margin:0;padding:0}
.runs li{display:grid;grid-template-columns:9.5em minmax(0,1fr) max-content max-content;gap:16px;align-items:center;padding:10px 0;border-top:1px solid var(--rule)}
.runs li:first-child{border-top:0;padding-top:0}
.when b{display:block;font-weight:600}
.when span{font-size:14px;color:var(--mute)}
.strip{display:flex;flex-wrap:wrap;gap:3px}
.strip i{width:12px;height:22px;border-radius:2px}
.strip .pass{background:var(--fundo)}
.strip .warn{background:var(--fundo);box-shadow:inset 0 -5px 0 var(--primary)}
.strip .fail{background:var(--primary)}
.strip .skip{border:1.5px dashed var(--light)}
.counts{font-size:14px;color:var(--mute);white-space:nowrap}
.counts b{color:var(--ink)}
.links{display:flex;gap:8px}
.links a{display:inline-flex;align-items:center;min-height:36px;padding:0 12px;border-radius:6px;border:1px solid var(--light);text-decoration:none;font-weight:500;font-size:14px;white-space:nowrap}
.links a.main{background:var(--primary);border-color:var(--primary);color:#fff}
.links a:hover{border-color:var(--primary)}
.links a:focus-visible{outline:3px solid var(--primary);outline-offset:2px}
.empty{background:var(--panel);border-left:4px solid var(--primary);padding:16px;border-radius:6px}
@media(max-width:820px){.top{grid-template-columns:minmax(0,1fr)}.month{grid-template-columns:minmax(0,1fr);gap:10px}}
@media(max-width:640px){.runs li{grid-template-columns:minmax(0,1fr) max-content;row-gap:8px}.strip{grid-column:1/-1;grid-row:2}.counts{grid-column:1;grid-row:3}.links{grid-column:2;grid-row:1}}
`;

function buildIndex(reportsDir) {
  const years = collect(reportsDir);
  const allRuns = years.flatMap((y) => y.months.flatMap((m) => m.runs));
  const last = allRuns[0];
  const monthsCount = years.reduce((n, y) => n + y.months.length, 0);

  const title = last
    ? (last.s.failed ? `Última execução: ${last.s.failed} de ${last.s.executed} respostas violam o Swagger` : `Última execução: todas as ${last.s.executed} respostas seguem o Swagger`)
    : 'Nenhum relatório gerado ainda';

  const figs = [
    [allRuns.length, allRuns.length === 1 ? 'execução registrada' : 'execuções registradas'],
    [monthsCount, monthsCount === 1 ? 'mês com relatórios' : 'meses com relatórios'],
    [last ? `${last.s.passed}/${last.s.executed}` : '—', 'aprovados na última', 'hl'],
  ].map(([n, l, c]) => `<div class="${c || ''}"><b>${n}</b><span>${l}</span></div>`).join('');

  const row = ({ href, run, s, d }) => {
    const cells = [...run.results.map(state), ...(run.meta.skipped || []).map(() => 'skip')]
      .map((st) => `<i class="${st}" title="${LABEL[st]}"></i>`).join('');
    return `<li>
      <div class="when"><b>${fmtDate(d)}</b><span>${fmtTime(d)} · ${esc(run.meta.baseUrl.replace(/^https?:\/\//, ''))}</span></div>
      <div class="strip" aria-label="${s.passed} de ${s.executed} aprovados">${cells}</div>
      <div class="counts"><b>${s.passed}/${s.executed}</b> passaram${s.failed ? ` · <b>${s.failed}</b> falharam` : ''}${s.warned ? ` · ${s.warned} avisos` : ''}</div>
      <div class="links"><a class="main" href="${esc(href)}/relatorio.html">Relatório</a><a href="${esc(href)}/relatorio.md">Markdown</a></div>
    </li>`;
  };

  const body = years.length
    ? years.map(({ y, months }) => `<section class="year" id="ano-${y}">
      <h2>${y} <span>${((n) => `${n} ${n === 1 ? 'execução' : 'execuções'}`)(months.reduce((n, m) => n + m.runs.length, 0))}</span></h2>
      ${months.map(({ m, runs }) => `<div class="month" id="ano-${y}-${String(m).padStart(2, '0')}">
        <h3>${MONTHS[m - 1]}<small>${runs.length} ${runs.length === 1 ? 'relatório' : 'relatórios'}</small></h3>
        <ul class="runs">${runs.map(row).join('')}</ul>
      </div>`).join('')}
    </section>`).join('')
    : '<p class="empty">Rode <code>npm run test:schema</code> com a API em execução para gerar o primeiro relatório.</p>';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Histórico de relatórios</title>
${FONTS}
<style>
/* VOICE work: arquivo de execuções, claro e ordenado
   IDEA livro de registro: uma linha por execução, agrupada por ano e mês
   PICTURE faixa de células por execução, um retângulo por teste, mostrando o resultado de relance
   COLOUR berinjela #382C3F no topo, roxo #78578F para ações e falhas, lilás #A98DBB, lavanda #D7CFDD
   TYPE Inter Tight 700 + Inter
   LAYOUT anos como seções, meses à esquerda, execuções à direita; no celular tudo em uma coluna */
${BASE_CSS}${CSS}
</style>
</head>
<body>
<header class="hd band"><div class="wrap"><div class="top">
  <div>
    <p class="meta">API de Compras · Testes de JSON Schema contra src/docs/swagger.json</p>
    <h1>${esc(title)}</h1>
    <p class="lede">Histórico dos relatórios finais, do mais recente para o mais antigo, agrupados por ano e mês. Cada faixa mostra um retângulo por combinação operação × status code.</p>
  </div>
  <div class="figs">${figs}</div>
</div>
<div class="legend"><span><i class="l-pass"></i>Passou</span><span><i class="l-warn"></i>Passou com aviso</span><span><i class="l-fail"></i>Falhou</span><span><i class="l-skip"></i>Não executado</span></div>
</div></header>
${years.length > 1 ? `<nav class="nav" aria-label="Anos"><div class="wrap">${years.map(({ y }) => `<a href="#ano-${y}">${y}</a>`).join('')}</div></nav>` : ''}
<main class="band"><div class="wrap">${body}</div></main>
<footer class="band"><div class="wrap">Gerado automaticamente por <code>npm run test:schema</code>. Para só reconstruir esta página: <code>npm run test:schema:index</code>.</div></footer>
</body>
</html>
`;
}

if (require.main === module) {
  const dir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'relatorios'));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), buildIndex(dir));
  console.log(`Índice atualizado: ${path.join(dir, 'index.html')}`);
}

module.exports = { buildIndex };
