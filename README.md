# API de Compras

## Descrição

API REST em JavaScript (Node.js + Express) para controle de compras. Uma **compra** é uma lista de produtos e suas quantidades que o usuário paga para levar para casa.

Principais características:

- Autenticação com **JWT** (Bearer token)
- **Banco de dados em memória**: não precisa instalar nada; os dados são recriados a cada inicialização
- Arquitetura em camadas: **Server → Controllers → Middlewares → Services → Models → Repositories**
- **Logs estruturados por camada**, com `requestId` para correlacionar todos os eventos de uma mesma requisição
- Documentação **Swagger (OpenAPI 3)** com interface interativa
- Endpoint **/health** para monitoramento

### Estrutura do projeto

```
compras/
├── logs/
│   └── app.log                 # Logs da aplicação (gerado em tempo de execução)
├── src/
│   ├── server.js               # Server: configura o Express e monta os controllers
│   ├── config/                 # Configurações (porta, JWT, logs)
│   ├── controllers/            # Controllers: registram rotas/verbos e tratam HTTP
│   ├── middlewares/            # Autenticação JWT, log de requisições e tratamento de erros
│   ├── services/               # Regras de negócio
│   ├── models/                 # Entidades e validações
│   ├── repositories/           # Acesso aos dados
│   ├── database/
│   │   ├── inMemoryDb.js       # Banco em memória
│   │   └── seed.json           # Dados de teste (usuários, produtos e compras)
│   ├── docs/
│   │   └── swagger.json        # Especificação OpenAPI da API
│   └── utils/                  # Logger, erros customizados (errors.js) e contexto da requisição
└── testes-json-schema/
    ├── schema-tests.js         # Testes de conformidade das respostas com o JSON Schema do Swagger
    ├── lib/                    # Validador, geradores de relatório e padrão visual
    └── relatorios/             # Histórico de relatórios (index.html + AAAA/MM/<execução>/)
```

Todos os erros de negócio e de autenticação usam as classes de `src/utils/errors.js` (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `UnprocessableError`), convertidas em resposta HTTP pelo `errorHandler`.

Fluxo de uma requisição:

```
Request → requestLogger → Controller (rota) → [authMiddleware] → Service → Model (validação) → Repository → inMemoryDb
                                                                                        ↓ erro
                                                                                 errorHandler → Response
```

## Como instalar

Pré-requisito: **Node.js 18+**.

```bash
npm install
npm start          # inicia em http://localhost:3000
# ou
npm run dev        # reinicia automaticamente ao alterar arquivos
```

### Variáveis de ambiente (opcionais)

| Variável         | Padrão                          | Descrição                                   |
|------------------|---------------------------------|---------------------------------------------|
| `PORT`           | `3000`                          | Porta HTTP                                  |
| `JWT_SECRET`     | `compras-super-secret-dev-key`  | Chave de assinatura do JWT                  |
| `JWT_EXPIRES_IN` | `1h`                            | Validade do token                           |
| `LOG_LEVEL`      | `debug`                         | `error`, `warn`, `info` ou `debug`          |
| `LOG_FILE`       | `logs/app.log`                  | Caminho do arquivo de log                   |

## Endpoints

| Método | Rota               | Auth | Descrição                                          |
|--------|--------------------|:----:|----------------------------------------------------|
| GET    | `/health`          |      | Verifica se a API está de pé e saudável            |
| POST   | `/auth/register`   |      | Cadastro de usuário                                |
| POST   | `/auth/login`      |      | Login de usuário (retorna o token JWT)             |
| GET    | `/products`        |      | Lista todos os produtos                            |
| GET    | `/products/:id`    |      | Detalhe de um produto                              |
| POST   | `/products`        | ✅   | Cadastra um produto                                |
| POST   | `/purchases`       | ✅   | Realiza uma compra                                 |
| GET    | `/purchases`       | ✅   | Lista as compras do usuário autenticado            |
| GET    | `/purchases/:id`   | ✅   | Detalhe de uma compra do usuário autenticado       |
| GET    | `/api-docs`        |      | Interface do Swagger                               |
| GET    | `/swagger.json`    |      | Especificação OpenAPI em JSON                      |

Rotas com ✅ exigem o header `Authorization: Bearer <token>`.

### Exemplos

**Login**

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"<email>","password":"<senha>"}'
```

Use qualquer usuário de [`src/database/seed.json`](src/database/seed.json).

**Realizar uma compra**

```bash
curl -X POST http://localhost:3000/purchases \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"items":[{"productId":2,"quantity":2},{"productId":3,"quantity":1}],"paymentMethod":"pix"}'
```

Formas de pagamento aceitas: `pix`, `credit_card`, `debit_card`, `boleto`.

### Regras da compra

- `items` deve ter ao menos um produto, sem `productId` repetido, e `quantity` inteira maior que zero
- Todos os produtos precisam existir (senão `404`) e ter estoque suficiente (senão `422`, com detalhes por produto)
- A verificação é feita para **todos** os itens antes de qualquer alteração: se um falhar, nada é gravado nem baixado do estoque
- O preço unitário é capturado no momento da compra; `subtotal` e `total` são calculados pela API
- Um usuário só consegue ver as próprias compras (compra de outro usuário retorna `403`)

### Formato de erro

```json
{ "error": "ValidationError", "message": "Dados de compra inválidos", "details": ["..."] }
```

| Status | Quando                                                  |
|--------|---------------------------------------------------------|
| 400    | Dados inválidos ou JSON malformado                      |
| 401    | Token ausente/inválido/expirado ou credenciais erradas  |
| 403    | Acesso a compra de outro usuário                        |
| 404    | Produto, compra ou rota inexistente                     |
| 409    | Email já cadastrado                                     |
| 422    | Estoque insuficiente                                    |
| 500    | Erro inesperado (detalhes apenas no log)                |

## Dados de teste

Os usuários, produtos e compras carregados ao iniciar a API ficam em [`src/database/seed.json`](src/database/seed.json). As senhas estão em texto puro nesse arquivo e são convertidas em hash bcrypt na inicialização. Nas compras do seed, nome, preço unitário, subtotal e total são calculados a partir dos produtos.

Para mudar os dados de teste, edite o JSON e reinicie a API.

## Testes de JSON Schema

Verificam se o corpo de cada resposta está em conformidade com o JSON Schema do Swagger (`src/docs/swagger.json`), para cada combinação de operação (verbo + endpoint) e status code documentada.

### Como executar

Com a API rodando em outro terminal (`npm start`):

```bash
npm run test:schema
```

Variáveis opcionais:

| Variável      | Padrão                           | Descrição                         |
|---------------|----------------------------------|-----------------------------------|
| `BASE_URL`    | `http://localhost:3000`          | Endereço da API testada           |
| `REPORTS_DIR` | `testes-json-schema/relatorios`  | Pasta onde o histórico é gravado  |

O comando termina com código de saída `1` se alguma resposta violar o schema. Os testes criam um usuário, um produto e uma compra no banco em memória.

### Onde ver os relatórios

Cada execução grava um relatório final em `testes-json-schema/relatorios/AAAA/MM/AAAA-MM-DD_HH-mm-ss/`:

| Arquivo          | Conteúdo                                                                 |
|------------------|--------------------------------------------------------------------------|
| `relatorio.html` | Relatório visual: matriz operação × status, possíveis erros e cada teste |
| `relatorio.md`   | O mesmo relatório em Markdown                                            |
| `results.json`   | Dados brutos da execução                                                 |

O histórico completo, agrupado por ano e mês, fica em **`testes-json-schema/relatorios/index.html`** (abra no navegador). Ele é atualizado a cada execução; para só reconstruí-lo:

```bash
npm run test:schema:index
```

Tokens JWT são omitidos dos relatórios.

## Testes automatizados (Mocha + Chai)

Automatizam as verificações de JSON Schema: uma por operação (verbo + endpoint) × status code documentado no Swagger.

```bash
cp .env.example .env   # preencha as credenciais de teste (usuários do seed.json)
npm start              # em outro terminal: a API precisa estar de pé
npm test               # todos os módulos + relatório Mochawesome
npm run test:auth      # também: test:health, test:products, test:purchases
npm run test:console   # saída só no console
```

| Pasta/arquivo | Conteúdo |
|---|---|
| `test/<modulo>/*.test.js` | Testes por módulo: `health`, `auth`, `products`, `purchases` |
| `test/fixtures/*.json` | Massas de dados dos testes |
| `test/helpers/` | Funções reutilizáveis: `env` (.env), `api` (requisições), `auth` (login), `data` (fixtures), `schema` (asserções de JSON Schema), `inProcessApp` (API carregada no processo do teste, para simular banco indisponível) |
| `.env` | URL da API, caminho do Swagger e credenciais (não versionado) |
| `test/health` (503) | O 503 de `/health` não pode ser provocado via HTTP: esses testes importam o `app` e corrompem uma coleção do banco em memória temporariamente |
| `relatórios/mochawesome/relatorio-testes-api.html` | Relatório HTML; cada teste traz a requisição, o schema esperado, o corpo recebido e os erros (tokens e senhas mascarados) |

## Testes de performance (k6)

Exercitam o fluxo principal (resposta 2xx) das 9 operações do Swagger com 50 usuários virtuais: ramp-up de 5 s, 30 s de carga sustentada e ramp-down de 5 s. Critérios por operação: p95 < 200 ms e taxa de falha < 1%. Se algum critério falhar, o k6 termina com código 99.

```bash
npm run test:performance
```

| Pasta/arquivo | Conteúdo |
|---|---|
| `k6/compras-performance.js` | Cenário, thresholds, setup (produto com 1.000.000 de unidades) e fluxo por iteração |
| `k6/helpers/` | `env` (lê o `.env`), `api` (chamadas reutilizáveis com tags e checks), `report` (relatório) |
| `k6/data/*.json` | Configuração de carga e massa de dados |
| `relatórios/performance/relatorio-performance.html` | Relatório: configuração, métricas por operação, critérios e possíveis gargalos (não versionado) |

Requer o k6 instalado e a variável `PERF_NEW_USER_PASSWORD` no `.env`. Reinicie a API antes de cada execução: a carga cria milhares de usuários, produtos e compras no banco em memória.

## Pipeline (GitHub Actions)

O workflow [`.github/workflows/testes-api.yml`](.github/workflows/testes-api.yml) roda a cada pull request aberto, atualizado ou reaberto para a `main`: instala as dependências, inicia a API, consulta `/health` a cada 1 segundo até ela ficar de pé e executa `npm test`. Se algum teste falhar, a pipeline falha. O relatório Mochawesome e os logs da API ficam disponíveis como artefatos da execução.

As senhas de teste vêm dos secrets do repositório `USER_PASSWORD`, `OTHER_USER_PASSWORD` e `INVALID_PASSWORD` (este último deve ser diferente da senha dos usuários).

## Logs

Cada camada tem seu próprio logger (`Server`, `Database`, `Middleware:Request`, `Middleware:Auth`, `Middleware:Error`, `Controller:*`, `Service:*`, `Repository:*`).

- **Console**: formato legível e colorido
- **Arquivo** `logs/app.log`: uma linha JSON por evento

Toda requisição recebe um `requestId` (devolvido no header `X-Request-Id`; também é possível enviá-lo na requisição). Todos os logs daquela requisição, em todas as camadas, carregam o mesmo `requestId`:

```bash
# Todos os eventos de uma requisição
grep '<request-id>' logs/app.log

# Apenas erros
grep '"level":"error"' logs/app.log

# Eventos de uma camada específica (requer jq)
jq 'select(.layer == "Service:Purchase")' logs/app.log
```

## URLs importantes

| Recurso          | URL                                  |
|------------------|--------------------------------------|
| API              | http://localhost:3000                |
| Swagger UI       | http://localhost:3000/api-docs       |
| OpenAPI (JSON)   | http://localhost:3000/swagger.json   |
| Health check     | http://localhost:3000/health         |

## Notas finais

- Como o banco é **em memória**, todos os dados criados (usuários, produtos, compras) são perdidos ao reiniciar a API, que volta ao estado dos dados de teste.
- O `JWT_SECRET` padrão é apenas para desenvolvimento; defina um valor próprio em qualquer outro ambiente.
- Senhas são armazenadas com hash **bcrypt** e nunca são retornadas pela API.
- O `server.js` exporta o `app` do Express sem iniciar o servidor quando importado, o que facilita os testes automatizados que você for escrever (ex.: com Supertest).
- Os testes de JSON Schema estão descritos em [Testes de JSON Schema](#testes-de-json-schema).

---

> Created in Porto, Portugal with AI and Coffee.
