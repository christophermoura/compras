// Relatório HTML de uma execução, no padrão visual de lib/theme.js
const { FONTS, BASE_CSS, esc, fmtDate, fmtTime } = require('./theme');
const { summarize, headline, groupedWarnings } = require('./run');

const CSS = `
.top{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:32px;align-items:end}
.board{margin-top:32px;background:var(--board);border-radius:10px;padding:18px}
.mx{border-collapse:separate;border-spacing:6px;width:100%;min-width:640px}
.mx th{font:600 13px Inter,sans-serif;color:var(--hdmute);text-align:center;padding:0 0 4px;white-space:nowrap}
.mx th.op{text-align:left}
.mx td.op{font-size:14px;white-space:nowrap;padding-right:10px;color:#fff}
.mx td.op em{font-style:normal;display:inline-block;min-width:3.6em;font-weight:600;color:var(--light)}
.mx td.c{height:40px;border-radius:6px;text-align:center;font-size:13px;font-weight:600}
.c.none{border:1px dashed #4a3d52}
.c a{display:flex;align-items:center;justify-content:center;height:40px;text-decoration:none;border-radius:6px}
.c.pass a{background:var(--fundo);color:var(--dark)}
.c.warn a{background:var(--fundo);color:var(--dark);box-shadow:inset 0 -5px 0 var(--primary)}
.c.fail a{background:var(--primary);color:#fff;outline:2px solid var(--light);outline-offset:-2px}
.c.skip{border:2px dashed var(--light)}
.c.skip a{color:var(--light)}
.c a:hover,.c a:focus-visible{outline:3px solid #fff;outline-offset:2px}
.issues{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 40px}
.issue{border-top:2px solid var(--primary);padding:14px 0 22px}
.issue p,.issue ul{margin:8px 0 0;color:var(--mute);max-width:66ch}
.issue ul{padding-left:20px}
.crit{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:40px}
.crit p{margin:0 0 12px;max-width:66ch}
.crit ul{margin:0;padding-left:20px;color:var(--mute)}
.crit li{margin-bottom:6px}
.crit li b{color:var(--ink)}
.run{background:var(--panel);border-left:4px solid var(--primary);border-radius:6px;padding:16px;font-size:14px}
.run pre{margin:8px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
.tests details{border-top:1px solid var(--rule)}
.tests details:last-child{border-bottom:1px solid var(--rule)}
.tests summary{display:grid;grid-template-columns:4em minmax(0,1fr) 13em 9.5em;gap:12px;align-items:center;padding:14px 4px;cursor:pointer;list-style:none;min-height:44px}
.tests summary::-webkit-details-marker{display:none}
.tests summary:hover{background:var(--panel)}
.tests summary:focus-visible{outline:3px solid var(--primary);outline-offset:-3px}
.tests .badge{justify-self:end}
.sid{font-weight:600;font-variant-numeric:tabular-nums}
.sop code{font-size:14px}
.sst{font-size:14px;color:var(--mute);white-space:nowrap}
.body{padding:4px 4px 28px}
.parts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
.part h3{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:18px 0 8px;font-size:15px}
.part h3 span{color:var(--mute);font-weight:500;font-family:Inter,sans-serif;font-size:13px}
.full{grid-column:1/-1}
pre.j{margin:0;background:var(--code);border:1px solid var(--rule);border-radius:6px;padding:12px;font-size:13px;line-height:1.5;max-height:420px;overflow:auto}
.copy{font:500 13px Inter,sans-serif;background:transparent;color:var(--ink);border:1px solid var(--rule);border-radius:6px;padding:6px 10px;min-height:32px;cursor:pointer}
.copy:hover{background:var(--panel)}
.copy:focus-visible{outline:2px solid var(--primary)}
.find{margin:0;padding-left:20px}
.find li{margin-bottom:4px}
.find .e{color:var(--accent);font-weight:600}
.find .w{color:var(--mute)}
.find .ok{list-style:none;margin-left:-20px}
@media(max-width:820px){.top,.crit,.issues,.parts{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){.tests summary{grid-template-columns:3.4em minmax(0,1fr) max-content;row-gap:2px}.sst{grid-column:2;grid-row:2}.tests .badge{grid-row:1/3;grid-column:3}.board{padding:12px}}
@media(prefers-reduced-motion:no-preference){:target summary{animation:flash 1.2s ease-out}@keyframes flash{from{background:var(--fundo)}}}
`;

// Roda no navegador: monta matriz, figuras e lista a partir dos dados embutidos
const CLIENT = `
{
const D = JSON.parse(document.getElementById('data').textContent);
const R = D.results, M = D.meta;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const skips = (M.skipped || []).map((k, i) => ({ id: 'NE' + String(i + 1).padStart(2, '0'), operation: k.operation, expectedStatus: k.status, reason: k.reason, skipped: true }));
const all = [...R, ...skips];
const state = (t) => t.skipped ? 'skip' : t.errors.length ? 'fail' : t.warnings.length ? 'warn' : 'pass';
const label = { pass: 'Passou', warn: 'Passou, com aviso', fail: 'Falhou', skip: 'Não executado' };
const anchor = (t) => t.id.toLowerCase();

let ops = (M.operations || []).map((o) => [o.method, o.path]);
if (!ops.length) ops = [...new Set(all.map((t) => t.operation))].map((o) => o.split(' '));
const codes = [...new Set(((M.operations || []).length ? M.operations.flatMap((o) => o.statuses) : all.map((t) => t.expectedStatus)))].sort((a, b) => a - b);
const find = (m, p, c) => all.find((t) => t.operation === m + ' ' + p && t.expectedStatus === c);
const documented = (m, p, c) => { const o = (M.operations || []).find((x) => x.method === m && x.path === p); return o ? o.statuses.includes(c) : !!find(m, p, c); };

document.getElementById('mx').innerHTML =
  '<thead><tr><th class="op" scope="col">Operação</th>' + codes.map((c) => '<th scope="col">' + c + '</th>').join('') + '</tr></thead><tbody>' +
  ops.map(([m, p]) => '<tr><td class="op"><em>' + esc(m) + '</em><code>' + esc(p) + '</code></td>' + codes.map((c) => {
    const t = find(m, p, c);
    if (!t) return documented(m, p, c) ? '<td class="c skip" title="Documentado, sem teste"></td>' : '<td class="c none" aria-label="não documentado"></td>';
    const s = state(t);
    return '<td class="c ' + s + '"><a href="#' + anchor(t) + '" title="' + esc(t.id + ': ' + label[s]) + '">' + (s === 'skip' ? '—' : esc(t.id.slice(2))) + '</a></td>';
  }).join('') + '</tr>').join('') + '</tbody>';

const block = (title, sub, obj, full) => {
  const text = typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2);
  return '<div class="part' + (full ? ' full' : '') + '"><h3>' + title + ' <span>' + esc(sub) + ' <button class="copy" type="button">Copiar</button></span></h3><pre class="j">' + esc(text) + '</pre></div>';
};
document.getElementById('list').innerHTML = all.map((t) => {
  const s = state(t);
  const head = '<summary><span class="sid">' + esc(t.id) + '</span><span class="sop"><code>' + esc(t.operation) + '</code></span><span class="sst">esperado ' + t.expectedStatus + (t.response ? ' · recebido ' + t.response.status : '') + '</span><span class="badge b-' + s + '">' + label[s] + '</span></summary>';
  if (t.skipped) return '<details id="' + anchor(t) + '">' + head + '<div class="body"><p>' + esc(t.reason) + '</p></div></details>';
  const findings = (t.errors.length ? t.errors.map((e) => '<li class="e">Erro: ' + esc(e) + '</li>').join('') : '<li class="ok">Nenhum erro: a resposta está em conformidade com o schema.</li>') +
    t.warnings.map((w) => '<li class="w">Aviso: ' + esc(w) + '</li>').join('');
  return '<details id="' + anchor(t) + '">' + head + '<div class="body"><div class="parts">' +
    block('1. Requisição enviada', t.request.method + ' ' + t.request.url, t.request, true) +
    block('2. JSON Schema esperado', 'status ' + t.expectedStatus, t.expectedSchema) +
    block('3. JSON recebido', 'status ' + t.response.status, t.response.body) +
    '<div class="part full"><h3>4. Possíveis erros identificados</h3><ul class="find">' + findings + '</ul></div>' +
    '</div></div></details>';
}).join('');

const openHash = () => {
  const id = location.hash.slice(1);
  const d = id && document.getElementById(id);
  if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView({ block: 'start' }); }
};
window.addEventListener('hashchange', openHash);
openHash();

document.addEventListener('click', async (e) => {
  const b = e.target.closest('.copy');
  if (!b) return;
  e.preventDefault();
  const pre = b.closest('.part').querySelector('pre');
  try { await navigator.clipboard.writeText(pre.textContent); b.textContent = 'Copiado'; }
  catch { b.textContent = 'Selecione e copie'; }
  setTimeout(() => { b.textContent = 'Copiar'; }, 1600);
});
}
`;

function buildHtml(run, { indexHref } = {}) {
  const { meta } = run;
  const s = summarize(run);
  const d = new Date(meta.startedAt);
  const warnings = groupedWarnings(run);
  const fails = run.results.filter((t) => t.errors.length);
  const notes = meta.specNotes || [];
  const skipped = meta.skipped || [];
  const json = JSON.stringify(run).replace(/</g, '\\u003c');

  const figs = [
    [s.documented, 'combinações documentadas'], [s.executed, 'testes executados'], [s.passed, 'passaram'],
    [s.failed, 'falharam', s.failed ? 'hl' : ''], [s.warned, 'com aviso', 'hl'], [s.skipped, 'não executados', s.skipped ? 'hl' : ''],
  ].map(([n, l, c]) => `<div class="${c || ''}"><b>${n}</b><span>${l}</span></div>`).join('');

  const issues = [
    fails.length
      ? `<div class="issue"><h3>Respostas que violam o schema</h3><ul>${fails.map((t) => `<li><a href="#${t.id.toLowerCase()}">${esc(t.id)}</a> <code>${esc(t.operation)}</code> → ${t.expectedStatus}: ${esc(t.errors[0])}</li>`).join('')}</ul></div>`
      : '<div class="issue"><h3>Nenhuma resposta violou o schema</h3><p>Todos os corpos recebidos respeitam tipos, enums, formatos e oneOf documentados.</p></div>',
    ...notes.map((n) => `<div class="issue"><h3>${esc(n.title)}</h3><p>${esc(n.text)}</p></div>`),
    ...(warnings.length ? [`<div class="issue"><h3>Avisos permitidos pelo schema</h3><ul>${warnings.map((w) => `<li>${esc(w.message)} <span>(${w.ids.length}: ${esc(w.ids.join(', '))})</span></li>`).join('')}</ul></div>`] : []),
    ...skipped.map((k) => `<div class="issue"><h3><code>${esc(k.operation)}</code> → ${k.status} não executado</h3><p>${esc(k.reason)}</p></div>`),
  ].join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Conformidade JSON Schema</title>
${FONTS}
<style>
/* VOICE work: relatório de QA para colegas, conclusão primeiro, calmo e exato
   IDEA quadro de status: cada operação é uma linha, cada status code uma estação, acesa ou sinalizada
   PICTURE matriz operação × status, cada combinação documentada como célula
   COLOUR berinjela #382C3F no topo, roxo #78578F para destaque e falhas, lilás #A98DBB, lavanda #D7CFDD para aprovados e fundos
   TYPE Inter Tight 700 + Inter, JetBrains Mono para JSON
   LAYOUT conclusão e números no topo, matriz larga abaixo; no celular empilha título, matriz (rola), números */
${BASE_CSS}${CSS}
</style>
</head>
<body>
<header class="hd band">
  <div class="wrap">
    <div class="top">
      <div>
        <p class="meta">API de Compras · ${esc(meta.spec || 'src/docs/swagger.json')} · ${fmtDate(d)} às ${fmtTime(d)}${indexHref ? ` · <a href="${esc(indexHref)}">Histórico de relatórios</a>` : ''}</p>
        <h1>${esc(headline(s))}</h1>
        <p class="lede">Cada combinação de operação e status code documentada foi provocada contra ${esc(meta.baseUrl)} e o corpo da resposta foi validado contra o JSON Schema correspondente.</p>
      </div>
      <div class="figs">${figs}</div>
    </div>
    <div class="board">
      <div class="scroll"><table class="mx" id="mx" aria-label="Matriz operação por status code"></table></div>
      <div class="legend">
        <span><i class="l-pass"></i>Passou</span><span><i class="l-warn"></i>Passou com aviso</span><span><i class="l-fail"></i>Falhou</span><span><i class="l-skip"></i>Não executado</span><span><i class="l-none"></i>Status não documentado</span>
      </div>
    </div>
  </div>
</header>

<nav class="nav" aria-label="Seções"><div class="wrap">
  <a href="#pontos">Possíveis erros</a><a href="#criterio">Critério</a><a href="#testes">Testes</a>${indexHref ? `<a href="${esc(indexHref)}">Histórico</a>` : ''}
</div></nav>

<section class="band" id="pontos"><div class="wrap">
  <h2>Possíveis erros e pontos de atenção</h2>
  <div class="issues">${issues}</div>
</div></section>

<section class="band" id="criterio" style="padding-top:0"><div class="wrap">
  <h2>Como cada resposta foi julgada</h2>
  <div class="crit">
    <div>
      <p>Para cada combinação operação × status code documentada, uma requisição provocou aquele status (usando os dados de <code>src/database/seed.json</code>) e o corpo foi validado contra o schema do Swagger, com <code>$ref</code> resolvido.</p>
      <ul>
        <li><b>Verificado:</b> status code, <code>Content-Type: application/json</code>, <code>type</code> (inteiro × número), <code>enum</code>, <code>format</code> (<code>date-time</code>, <code>email</code>), <code>oneOf</code>, <code>items</code>, <code>required</code>, <code>additionalProperties</code>.</li>
        <li><b>Erro:</b> a resposta viola o schema, e o teste falha.</li>
        <li><b>Aviso:</b> diferença que o schema permite, como uma propriedade documentada que não veio.</li>
      </ul>
    </div>
    <div class="run">Para gerar um novo relatório, com a API em execução:
      <pre>npm run test:schema</pre>
      <p style="margin:12px 0 0;color:var(--mute)">Os testes criam um usuário, um produto e uma compra no banco em memória, que volta ao estado inicial ao reiniciar a API. Tokens JWT são omitidos dos relatórios.</p>
    </div>
  </div>
</div></section>

<section class="band tests" id="testes" style="padding-top:0"><div class="wrap">
  <h2>${s.documented} combinações, uma por linha</h2>
  <p style="margin:-4px 0 16px;color:var(--mute)">Abra uma linha para ver a requisição enviada, o JSON Schema esperado, o JSON recebido e os erros identificados.</p>
  <div id="list"></div>
</div></section>

<footer class="band"><div class="wrap">Execução iniciada em ${fmtDate(d)} às ${fmtTime(d)} · ${esc(meta.baseUrl)}${indexHref ? ` · <a href="${esc(indexHref)}">Ver todos os relatórios</a>` : ''}</div></footer>

<script type="application/json" id="data">${json}</script>
<script>${CLIENT}</script>
</body>
</html>
`;
}

module.exports = { buildHtml };
