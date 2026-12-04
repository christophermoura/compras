// Grava uma execução no histórico: results.json, relatorio.md, relatorio.html e atualiza o índice
const fs = require('fs');
const path = require('path');
const { buildMarkdown } = require('./report-md');
const { buildHtml } = require('./report-html');
const { buildIndex } = require('./report-index');

function writeReports(run, dir, reportsDir) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'results.json'), `${JSON.stringify(run, null, 2)}\n`);
  fs.writeFileSync(path.join(dir, 'relatorio.md'), buildMarkdown(run));
  const indexHref = path.relative(dir, path.join(reportsDir, 'index.html')).split(path.sep).join('/');
  fs.writeFileSync(path.join(dir, 'relatorio.html'), buildHtml(run, { indexHref }));
  fs.writeFileSync(path.join(reportsDir, 'index.html'), buildIndex(reportsDir));
}

module.exports = { writeReports };
