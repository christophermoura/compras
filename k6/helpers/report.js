// Gera o relatório HTML (relatórios/performance) e um resumo no console a partir do
// objeto `data` do handleSummary do k6.

const REPORT_DIR = 'relatórios/performance';

// Características conhecidas de cada operação que podem explicar tempos altos
const HINTS = {
  'POST /auth/register': 'gera hash bcrypt (custo 10) da senha, operação intencionalmente cara em CPU',
  'POST /auth/login': 'compara a senha com bcrypt (custo 10), operação intencionalmente cara em CPU',
  'GET /products': 'devolve a lista completa, sem paginação; a lista cresce com os produtos criados durante a carga',
  'POST /products': 'grava no banco em memória e registra logs',
  'POST /purchases': 'valida itens, estoque e calcula totais antes de gravar',
  'GET /purchases': 'filtra todas as compras do banco pelo usuário (varredura linear)',
  'GET /purchases/{id}': 'busca linear da compra no array do banco em memória',
  'GET /products/{id}': 'busca linear do produto no array do banco em memória',
};

// O runtime do k6 não localiza datas: formata dd/mm/aaaa hh:mm:ss manualmente
const two = (n) => String(n).padStart(2, '0');
const dataBR = (d) => `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ms = (v) => (v === undefined || v === null ? '—' : `${v.toFixed(1)} ms`);
const pct = (v) => (v === undefined || v === null ? '—' : `${(v * 100).toFixed(2)}%`);

function metric(data, name, op) {
  return data.metrics[`${name}{operacao:${op}}`];
}

function collect(data, operacoes, carga) {
  return operacoes.map((op) => {
    const dur = metric(data, 'http_req_duration', op);
    const failed = metric(data, 'http_req_failed', op);
    const reqs = metric(data, 'http_reqs', op);
    const exercised = !!(reqs && reqs.values.count > 0);
    const v = exercised && dur ? dur.values : {};
    // Operação não exercitada nunca conta como aprovada
    const p95Ok = exercised && !!(dur && dur.thresholds && Object.values(dur.thresholds).every((t) => t.ok));
    const failOk = exercised && !!(failed && failed.thresholds && Object.values(failed.thresholds).every((t) => t.ok));
    return {
      op,
      exercised,
      count: exercised ? reqs.values.count : 0,
      rps: exercised ? reqs.values.rate : 0,
      avg: v.avg, p90: v['p(90)'], p95: v['p(95)'], max: v.max, med: v.med,
      failRate: exercised && failed ? failed.values.rate : undefined,
      p95Ok, failOk,
      ok: p95Ok && failOk,
      p95Limit: carga.thresholds.p95Ms,
    };
  });
}

function bottlenecks(rows, carga) {
  const out = [];
  const slow = rows.filter((r) => !r.p95Ok).sort((a, b) => (b.p95 || 0) - (a.p95 || 0));
  const fast = rows.filter((r) => r.p95Ok);
  const auth = rows.filter((r) => r.op.startsWith('POST /auth'));

  const authSlow = auth.filter((r) => !r.p95Ok);
  const lightSlow = slow.filter((r) => !r.op.startsWith('POST /auth'));
  const saturation = authSlow.length > 0 && lightSlow.length > 0;

  if (!slow.length) {
    out.push(`Todas as operações ficaram com p95 abaixo de ${carga.thresholds.p95Ms} ms; nenhum gargalo relevante com esta carga.`);
  } else {
    out.push(`Operações acima do limite de p95 (${carga.thresholds.p95Ms} ms), da mais lenta para a menos lenta: ${slow.map((r) => `${r.op} (${ms(r.p95)})`).join(', ')}.`);
    // Com o event loop saturado, a lentidão das operações leves vem da fila, não delas mesmas:
    // nesse caso só as características das operações de autenticação são relevantes.
    for (const r of (saturation ? authSlow : slow)) if (HINTS[r.op]) out.push(`${r.op}: ${HINTS[r.op]}.`);
  }

  if (saturation) {
    out.push('Operações leves (sem bcrypt) também ficaram lentas junto com as de autenticação. A API atende as requisições em uma única thread do Node.js: se o hash/comparação de senha roda nessa thread (ex.: bcryptjs, ou chamadas síncronas como hashSync), as demais requisições esperam na fila. Isso indica saturação do event loop causada pelas operações de autenticação, não lentidão própria das outras rotas.');
  }

  const failing = rows.filter((r) => !r.failOk);
  if (failing.length) {
    out.push(`Taxa de falha acima de ${pct(carga.thresholds.maxFailRate)} em: ${failing.map((r) => `${r.op} (${pct(r.failRate)})`).join(', ')}.`);
  }

  const notExercised = rows.filter((r) => !r.exercised);
  if (notExercised.length) out.push(`Operações não exercitadas: ${notExercised.map((r) => r.op).join(', ')}.`);

  if (fast.length && slow.length) out.push(`Dentro do limite: ${fast.map((r) => r.op).join(', ')}.`);
  return out;
}

function renderHtml(data, rows, notes, { carga, baseUrl }) {
  const total = data.metrics.http_reqs ? data.metrics.http_reqs.values : { count: 0, rate: 0 };
  const iterations = data.metrics.iterations ? data.metrics.iterations.values.count : 0;
  const checks = data.metrics.checks ? data.metrics.checks.values : null;
  const passed = rows.filter((r) => r.ok).length;
  const allOk = passed === rows.length;
  const durationMs = data.state ? data.state.testRunDurationMs : 0;
  const badge = (ok) => `<span class="badge ${ok ? 'ok' : 'fail'}">${ok ? 'PASSOU' : 'FALHOU'}</span>`;

  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<title>Relatório de performance — API de Compras</title>
<style>
body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:0;padding:32px;background:#f6f7f9;color:#1d2330}
h1{margin:0 0 4px}h2{margin:28px 0 10px;font-size:18px}.muted{color:#6b7280}
.summary{display:flex;gap:12px;margin:20px 0;flex-wrap:wrap}.tile{background:#fff;border-radius:10px;padding:14px 20px;box-shadow:0 1px 2px #0001;min-width:130px}.tile b{font-size:24px;display:block}
table{border-collapse:collapse;min-width:640px;background:#fff;width:100%;border-radius:10px;overflow:hidden;box-shadow:0 1px 2px #0001}
th,td{padding:8px 12px;border-bottom:1px solid #eceef2;text-align:left;font-size:14px}th{background:#eef0f4}td.num{text-align:right;font-variant-numeric:tabular-nums}
.badge{font-size:12px;padding:2px 8px;border-radius:999px;font-weight:600;color:#fff}.badge.ok{background:#15803d}.badge.fail{background:#b91c1c}
.wrap{overflow-x:auto;border-radius:10px}.bad{color:#b91c1c;font-weight:600}.good{color:#15803d}
ul.notes li{margin:6px 0}
</style></head><body>
<h1>Relatório de performance — API de Compras</h1>
<p class="muted">${esc(baseUrl)} · k6 · executado em ${dataBR(new Date())} · duração ${(durationMs / 1000).toFixed(1)} s</p>
<div class="summary">
  <div class="tile"><b>${badge(allOk)}</b>resultado geral</div>
  <div class="tile"><b>${passed}/${rows.length}</b>operações dentro dos critérios</div>
  <div class="tile"><b>${total.count}</b>requisições (${total.rate.toFixed(1)}/s)</div>
  <div class="tile"><b>${iterations}</b>iterações do fluxo</div>
  <div class="tile"><b>${checks ? pct(checks.rate) : '—'}</b>checks de status OK</div>
</div>

<h2>1) Configuração de carga</h2>
<table><thead><tr><th>Item</th><th>Valor</th></tr></thead><tbody>
<tr><td>Usuários virtuais</td><td>${carga.virtualUsers} simultâneos</td></tr>
${carga.stages.map((s) => `<tr><td>${esc(s.fase)}</td><td>${esc(s.duration)} → ${s.target} usuários</td></tr>`).join('')}
<tr><td>Fluxo por iteração</td><td>As 9 operações em sequência, cada iteração com um usuário novo (cadastro + login)</td></tr>
<tr><td>Critérios por operação</td><td>p95 &lt; ${carga.thresholds.p95Ms} ms e taxa de falha &lt; ${pct(carga.thresholds.maxFailRate)}</td></tr>
</tbody></table>

<h2>2) Métricas por operação</h2>
<div class="wrap"><table><thead><tr><th>Operação</th><th>Requisições</th><th>Req/s</th><th>Média</th><th>p90</th><th>p95</th><th>Máximo</th><th>Taxa de erro</th></tr></thead><tbody>
${rows.map((r) => `<tr><td><b>${esc(r.op.split(' ')[0])}</b> ${esc(r.op.split(' ')[1])}</td><td class="num">${r.count}</td><td class="num">${r.rps.toFixed(1)}</td><td class="num">${ms(r.avg)}</td><td class="num">${ms(r.p90)}</td><td class="num ${r.p95Ok ? 'good' : 'bad'}">${ms(r.p95)}</td><td class="num">${ms(r.max)}</td><td class="num ${r.failOk ? 'good' : 'bad'}">${pct(r.failRate)}</td></tr>`).join('')}
</tbody></table></div>

<h2>3) Critérios de aceitação</h2>
<table><thead><tr><th>Operação</th><th>p95 &lt; ${carga.thresholds.p95Ms} ms</th><th>Falhas &lt; ${pct(carga.thresholds.maxFailRate)}</th><th>Resultado</th></tr></thead><tbody>
${rows.map((r) => `<tr><td><b>${esc(r.op.split(' ')[0])}</b> ${esc(r.op.split(' ')[1])}</td><td>${badge(r.p95Ok)} ${ms(r.p95)}</td><td>${badge(r.failOk)} ${pct(r.failRate)}</td><td>${badge(r.ok)}</td></tr>`).join('')}
</tbody></table>

<h2>4) Possíveis gargalos identificados</h2>
<ul class="notes">${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
</body></html>`;
}

function renderText(rows, carga) {
  const pad = (s, n) => String(s).padEnd(n);
  const lines = ['', `Critérios por operação: p95 < ${carga.thresholds.p95Ms} ms e falhas < ${pct(carga.thresholds.maxFailRate)}`, ''];
  lines.push(`${pad('Operação', 22)}${pad('Req', 8)}${pad('Média', 12)}${pad('p95', 12)}${pad('Erro', 10)}Resultado`);
  for (const r of rows) {
    lines.push(`${pad(r.op, 22)}${pad(r.count, 8)}${pad(ms(r.avg), 12)}${pad(ms(r.p95), 12)}${pad(pct(r.failRate), 10)}${r.ok ? 'PASSOU' : 'FALHOU'}`);
  }
  lines.push('', `Relatório: ${REPORT_DIR}/relatorio-performance.html`, '');
  return lines.join('\n');
}

export function buildSummary(data, { carga, operacoes, baseUrl }) {
  const rows = collect(data, operacoes, carga);
  const notes = bottlenecks(rows, carga);
  return {
    stdout: renderText(rows, carga),
    [`${REPORT_DIR}/relatorio-performance.html`]: renderHtml(data, rows, notes, { carga, baseUrl }),
    [`${REPORT_DIR}/resumo.json`]: JSON.stringify({ carga, operacoes: rows, gargalos: notes }, null, 2),
  };
}
