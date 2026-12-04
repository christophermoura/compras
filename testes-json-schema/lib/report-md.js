// Relatório em Markdown de uma execução
const { summarize, headline, groupedWarnings, state } = require('./run');
const { fmtDate, fmtTime } = require('./theme');

const j = (v) => `\`\`\`json\n${JSON.stringify(v, null, 2)}\n\`\`\``;
const ICON = { pass: '✅ PASSOU', warn: '✅ PASSOU (com aviso)', fail: '❌ FALHOU' };

function buildMarkdown(run) {
  const { meta, results } = run;
  const s = summarize(run);
  const d = new Date(meta.startedAt);
  const skipped = meta.skipped || [];
  const warnings = groupedWarnings(run);

  let md = `# Relatório — Conformidade de JSON Schema da API de Compras

- **Execução:** ${fmtDate(d)} às ${fmtTime(d)}
- **Base URL:** ${meta.baseUrl}
- **Especificação:** \`${meta.spec || 'src/docs/swagger.json'}\`

## ${headline(s)}

| Resultado | Quantidade |
|---|---|
| Combinações operação × status documentadas | ${s.documented} |
| Testes executados | ${s.executed} |
| Passaram | ${s.passed} |
| Falharam | ${s.failed} |
| Com aviso | ${s.warned} |
| Não executados | ${s.skipped} |

| ID | Operação | Status esperado | Status recebido | Resultado | Avisos |
|---|---|---|---|---|---|
${results.map((t) => `| ${t.id} | \`${t.operation}\` | ${t.expectedStatus} | ${t.response.status} | ${ICON[state(t)]} | ${t.warnings.length} |`).join('\n')}
${skipped.map((k) => `| — | \`${k.operation}\` | ${k.status} | — | ⚪ NÃO EXECUTADO | — |`).join('\n')}

## Possíveis erros identificados

`;
  const fails = results.filter((t) => t.errors.length);
  md += fails.length
    ? fails.map((t) => `- **${t.id} \`${t.operation}\` → ${t.expectedStatus}**\n${t.errors.map((e) => `  - ${e}`).join('\n')}`).join('\n')
    : '- Nenhuma resposta violou o JSON Schema documentado.';

  if (warnings.length) {
    md += `\n\n### Avisos (permitidos pelo schema)\n\n${warnings.map((w) => `- ${w.message} — ${w.ids.join(', ')}`).join('\n')}`;
  }
  if ((meta.specNotes || []).length) {
    md += `\n\n### Pontos de atenção na especificação\n\n${meta.specNotes.map((n) => `- **${n.title}:** ${n.text}`).join('\n')}`;
  }
  if (skipped.length) {
    md += `\n\n### Não executados\n\n${skipped.map((k) => `- \`${k.operation}\` → ${k.status}: ${k.reason}`).join('\n')}`;
  }

  md += '\n\n## Detalhamento dos testes\n';
  for (const t of results) {
    md += `
---

### ${t.id} — \`${t.operation}\` → ${t.expectedStatus} — ${ICON[state(t)]}

**1. Requisição enviada**

${j(t.request)}

**2. JSON Schema esperado (status ${t.expectedStatus})**

${j(t.expectedSchema)}

**3. JSON recebido no corpo da resposta (status ${t.response.status}, \`${t.response.contentType}\`)**

${j(t.response.body)}

**4. Possíveis erros identificados**

${t.errors.length ? t.errors.map((e) => `- ❌ ${e}`).join('\n') : '- Nenhum erro: a resposta está em conformidade com o schema.'}
${t.warnings.map((w) => `- ⚠️ ${w}`).join('\n')}
`;
  }
  return md;
}

module.exports = { buildMarkdown };
