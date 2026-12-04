// Configuração do Mocha: relatório HTML com Mochawesome
module.exports = {
  timeout: 10000,
  reporter: 'mochawesome',
  'reporter-option': [
    'reportDir=relatórios/mochawesome',
    'reportFilename=relatorio-testes-api',
    'reportTitle=API de Compras - Testes Automatizados',
    'reportPageTitle=API de Compras - Testes Automatizados',
    'charts=true',
    'code=true',
    'inline=true',
  ],
};
