const express = require('express');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');
const swaggerDocument = require('./docs/swagger.json');
const requestLogger = require('./middlewares/requestLogger');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const healthController = require('./controllers/healthController');
const authController = require('./controllers/authController');
const productController = require('./controllers/productController');
const purchaseController = require('./controllers/purchaseController');
const { createLogger } = require('./utils/logger');

const logger = createLogger('Server');

const app = express();

app.use(express.json());
app.use(requestLogger);

// Documentação
app.get('/swagger.json', (req, res) => res.json(swaggerDocument));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Controllers (cada um registra suas próprias rotas e verbos)
app.use(healthController);
app.use(authController);
app.use(productController);
app.use(purchaseController);

// Tratamento de erros
app.use(notFound);
app.use(errorHandler);

process.on('unhandledRejection', (reason) => logger.error('unhandledRejection', { error: reason }));
process.on('uncaughtException', (error) => {
  logger.error('uncaughtException', { error });
  process.exit(1);
});

if (require.main === module) {
  app.listen(config.port, () => {
    logger.info(`API de Compras rodando em http://localhost:${config.port}`);
    logger.info(`Swagger disponível em http://localhost:${config.port}/api-docs`);
  });
}

module.exports = app;
