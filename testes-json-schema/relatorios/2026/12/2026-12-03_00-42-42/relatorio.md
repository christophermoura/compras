# Relatório — Conformidade de JSON Schema da API de Compras

- **Execução:** 03/12/2026 às 00:42
- **Base URL:** http://localhost:3000
- **Especificação:** `docs/swagger.json`

## Todas as 26 respostas testadas seguem o Swagger

| Resultado | Quantidade |
|---|---|
| Combinações operação × status documentadas | 27 |
| Testes executados | 26 |
| Passaram | 26 |
| Falharam | 0 |
| Com aviso | 12 |
| Não executados | 1 |

| ID | Operação | Status esperado | Status recebido | Resultado | Avisos |
|---|---|---|---|---|---|
| CT01 | `GET /health` | 200 | 200 | ✅ PASSOU | 0 |
| CT02 | `POST /auth/register` | 201 | 201 | ✅ PASSOU | 0 |
| CT03 | `POST /auth/register` | 400 | 400 | ✅ PASSOU | 0 |
| CT04 | `POST /auth/register` | 409 | 409 | ✅ PASSOU (com aviso) | 1 |
| CT05 | `POST /auth/login` | 200 | 200 | ✅ PASSOU | 0 |
| CT06 | `POST /auth/login` | 400 | 400 | ✅ PASSOU | 0 |
| CT07 | `POST /auth/login` | 401 | 401 | ✅ PASSOU (com aviso) | 1 |
| CT08 | `GET /products` | 200 | 200 | ✅ PASSOU | 0 |
| CT09 | `POST /products` | 201 | 201 | ✅ PASSOU | 0 |
| CT10 | `POST /products` | 400 | 400 | ✅ PASSOU | 0 |
| CT11 | `POST /products` | 401 | 401 | ✅ PASSOU (com aviso) | 1 |
| CT12 | `GET /products/{id}` | 200 | 200 | ✅ PASSOU | 0 |
| CT13 | `GET /products/{id}` | 400 | 400 | ✅ PASSOU (com aviso) | 1 |
| CT14 | `GET /products/{id}` | 404 | 404 | ✅ PASSOU (com aviso) | 1 |
| CT15 | `POST /purchases` | 201 | 201 | ✅ PASSOU | 0 |
| CT16 | `POST /purchases` | 400 | 400 | ✅ PASSOU | 0 |
| CT17 | `POST /purchases` | 401 | 401 | ✅ PASSOU (com aviso) | 1 |
| CT18 | `POST /purchases` | 404 | 404 | ✅ PASSOU (com aviso) | 1 |
| CT19 | `POST /purchases` | 422 | 422 | ✅ PASSOU | 0 |
| CT20 | `GET /purchases` | 200 | 200 | ✅ PASSOU | 0 |
| CT21 | `GET /purchases` | 401 | 401 | ✅ PASSOU (com aviso) | 1 |
| CT22 | `GET /purchases/{id}` | 200 | 200 | ✅ PASSOU | 0 |
| CT23 | `GET /purchases/{id}` | 400 | 400 | ✅ PASSOU (com aviso) | 1 |
| CT24 | `GET /purchases/{id}` | 401 | 401 | ✅ PASSOU (com aviso) | 1 |
| CT25 | `GET /purchases/{id}` | 403 | 403 | ✅ PASSOU (com aviso) | 1 |
| CT26 | `GET /purchases/{id}` | 404 | 404 | ✅ PASSOU (com aviso) | 1 |
| — | `GET /health` | 503 | — | ⚪ NÃO EXECUTADO | — |

## Possíveis erros identificados

- Nenhuma resposta violou o JSON Schema documentado.

### Avisos (permitidos pelo schema)

- $: propriedade documentada "details" não veio na resposta — CT04, CT07, CT11, CT13, CT14, CT17, CT18, CT21, CT23, CT24, CT25, CT26

### Pontos de atenção na especificação

- **Schemas de resposta sem propriedades obrigatórias (required):** Health, User, Error, LoginResponse, Product, Purchase, PurchaseItem não declaram "required". Um corpo {} seria considerado válido, então a validação não detecta a ausência de campos essenciais.
- **oneOf ambíguo em Error.details:** As alternativas do oneOf compartilham o tipo "array". Um valor que satisfaça mais de uma alternativa (por exemplo, um array vazio) torna o oneOf inválido.

### Não executados

- `GET /health` → 503: Só ocorre com o banco em memória indisponível, situação que a API não permite provocar sem alteração de código. O schema é o mesmo do 200 (Health).

## Detalhamento dos testes

---

### CT01 — `GET /health` → 200 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/health",
  "headers": {}
}
```

**2. JSON Schema esperado (status 200)**

```json
{
  "type": "object",
  "properties": {
    "status": {
      "type": "string",
      "enum": [
        "UP",
        "DOWN"
      ]
    },
    "timestamp": {
      "type": "string",
      "format": "date-time"
    },
    "uptimeSeconds": {
      "type": "integer"
    },
    "checks": {
      "type": "object",
      "properties": {
        "database": {
          "type": "object",
          "properties": {
            "status": {
              "type": "string"
            },
            "users": {
              "type": "integer"
            },
            "products": {
              "type": "integer"
            },
            "purchases": {
              "type": "integer"
            }
          }
        },
        "memory": {
          "type": "object",
          "properties": {
            "rssMB": {
              "type": "number"
            },
            "heapUsedMB": {
              "type": "number"
            }
          }
        }
      }
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 200, `application/json; charset=utf-8`)**

```json
{
  "status": "UP",
  "timestamp": "2026-12-03T00:42:42.165Z",
  "uptimeSeconds": 87,
  "checks": {
    "database": {
      "status": "UP",
      "users": 3,
      "products": 6,
      "purchases": 3
    },
    "memory": {
      "rssMB": 64.8,
      "heapUsedMB": 11.3
    }
  }
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT02 — `POST /auth/register` → 201 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/auth/register",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "name": "Ana Costa",
    "email": "ana.1796258562164@email.com",
    "password": "123456"
  }
}
```

**2. JSON Schema esperado (status 201)**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer",
      "example": 1
    },
    "name": {
      "type": "string",
      "example": "Julio de Lima"
    },
    "email": {
      "type": "string",
      "example": "julio@email.com"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 201, `application/json; charset=utf-8`)**

```json
{
  "id": 4,
  "name": "Ana Costa",
  "email": "ana.1796258562164@email.com",
  "createdAt": "2026-12-03T00:42:42.240Z"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT03 — `POST /auth/register` → 400 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/auth/register",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "name": "A",
    "email": "email-invalido",
    "password": "1"
  }
}
```

**2. JSON Schema esperado (status 400)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 400, `application/json; charset=utf-8`)**

```json
{
  "error": "ValidationError",
  "message": "Dados de cadastro inválidos",
  "details": [
    "name é obrigatório e deve ter ao menos 2 caracteres",
    "email é obrigatório e deve ser válido",
    "password é obrigatório e deve ter ao menos 6 caracteres"
  ]
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT04 — `POST /auth/register` → 409 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/auth/register",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "name": "Julio de Lima",
    "email": "julio@email.com",
    "password": "123456"
  }
}
```

**2. JSON Schema esperado (status 409)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 409, `application/json; charset=utf-8`)**

```json
{
  "error": "ConflictError",
  "message": "Já existe um usuário cadastrado com este email"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta

---

### CT05 — `POST /auth/login` → 200 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/auth/login",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "email": "julio@email.com",
    "password": "123456"
  }
}
```

**2. JSON Schema esperado (status 200)**

```json
{
  "type": "object",
  "properties": {
    "token": {
      "type": "string"
    },
    "tokenType": {
      "type": "string",
      "example": "Bearer"
    },
    "expiresIn": {
      "type": "string",
      "example": "1h"
    },
    "user": {
      "type": "object",
      "properties": {
        "id": {
          "type": "integer",
          "example": 1
        },
        "name": {
          "type": "string",
          "example": "Julio de Lima"
        },
        "email": {
          "type": "string",
          "example": "julio@email.com"
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        }
      }
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 200, `application/json; charset=utf-8`)**

```json
{
  "token": "eyJhbGciOiJI…(token JWT omitido)",
  "tokenType": "Bearer",
  "expiresIn": "1h",
  "user": {
    "id": 1,
    "name": "Julio de Lima",
    "email": "julio@email.com",
    "createdAt": "2026-12-03T00:41:15.658Z"
  }
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT06 — `POST /auth/login` → 400 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/auth/login",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "email": "julio@email.com"
  }
}
```

**2. JSON Schema esperado (status 400)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 400, `application/json; charset=utf-8`)**

```json
{
  "error": "ValidationError",
  "message": "Dados de login inválidos",
  "details": [
    "password é obrigatório"
  ]
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT07 — `POST /auth/login` → 401 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/auth/login",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "email": "julio@email.com",
    "password": "senhaerrada"
  }
}
```

**2. JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 401, `application/json; charset=utf-8`)**

```json
{
  "error": "UnauthorizedError",
  "message": "Email ou senha inválidos"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta

---

### CT08 — `GET /products` → 200 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/products",
  "headers": {}
}
```

**2. JSON Schema esperado (status 200)**

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "example": 1
      },
      "name": {
        "type": "string",
        "example": "Notebook Dell Inspiron"
      },
      "description": {
        "type": "string"
      },
      "price": {
        "type": "number",
        "example": 4599.9
      },
      "stock": {
        "type": "integer",
        "example": 10
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 200, `application/json; charset=utf-8`)**

```json
[
  {
    "id": 1,
    "name": "Notebook Dell Inspiron",
    "description": "Notebook 15\" i7, 16GB RAM, 512GB SSD",
    "price": 4599.9,
    "stock": 10,
    "createdAt": "2026-12-03T00:41:15.659Z"
  },
  {
    "id": 2,
    "name": "Mouse Logitech MX Master 3",
    "description": "Mouse sem fio ergonômico",
    "price": 549.9,
    "stock": 25,
    "createdAt": "2026-12-03T00:41:15.659Z"
  },
  {
    "id": 3,
    "name": "Teclado Mecânico Keychron K2",
    "description": "Teclado mecânico sem fio, switch brown",
    "price": 699,
    "stock": 15,
    "createdAt": "2026-12-03T00:41:15.659Z"
  },
  {
    "id": 4,
    "name": "Monitor LG 27\" 4K",
    "description": "Monitor IPS 27 polegadas UHD",
    "price": 2199,
    "stock": 8,
    "createdAt": "2026-12-03T00:41:15.659Z"
  },
  {
    "id": 5,
    "name": "Headset HyperX Cloud II",
    "description": "Headset gamer com som surround 7.1",
    "price": 499.9,
    "stock": 30,
    "createdAt": "2026-12-03T00:41:15.659Z"
  },
  {
    "id": 6,
    "name": "Webcam Logitech C920",
    "description": "Webcam Full HD 1080p",
    "price": 389.9,
    "stock": 0,
    "createdAt": "2026-12-03T00:41:15.659Z"
  }
]
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT09 — `POST /products` → 201 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/products",
  "headers": {
    "Content-Type": "application/json",
    "Authorization": "Bearer <token julio@email.com>"
  },
  "body": {
    "name": "Cadeira Gamer",
    "description": "Cadeira ergonômica reclinável",
    "price": 1299.9,
    "stock": 5
  }
}
```

**2. JSON Schema esperado (status 201)**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer",
      "example": 1
    },
    "name": {
      "type": "string",
      "example": "Notebook Dell Inspiron"
    },
    "description": {
      "type": "string"
    },
    "price": {
      "type": "number",
      "example": 4599.9
    },
    "stock": {
      "type": "integer",
      "example": 10
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 201, `application/json; charset=utf-8`)**

```json
{
  "id": 7,
  "name": "Cadeira Gamer",
  "description": "Cadeira ergonômica reclinável",
  "price": 1299.9,
  "stock": 5,
  "createdAt": "2026-12-03T00:42:42.397Z"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT10 — `POST /products` → 400 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/products",
  "headers": {
    "Content-Type": "application/json",
    "Authorization": "Bearer <token julio@email.com>"
  },
  "body": {
    "name": "",
    "price": -1,
    "stock": "abc"
  }
}
```

**2. JSON Schema esperado (status 400)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 400, `application/json; charset=utf-8`)**

```json
{
  "error": "ValidationError",
  "message": "Dados de produto inválidos",
  "details": [
    "name é obrigatório",
    "price deve ser um número maior que zero",
    "stock deve ser um inteiro maior ou igual a zero"
  ]
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT11 — `POST /products` → 401 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/products",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "name": "Cadeira Gamer",
    "price": 1299.9,
    "stock": 5
  }
}
```

**2. JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 401, `application/json; charset=utf-8`)**

```json
{
  "error": "UnauthorizedError",
  "message": "Token de autenticação não informado"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta

---

### CT12 — `GET /products/{id}` → 200 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/products/1",
  "headers": {}
}
```

**2. JSON Schema esperado (status 200)**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer",
      "example": 1
    },
    "name": {
      "type": "string",
      "example": "Notebook Dell Inspiron"
    },
    "description": {
      "type": "string"
    },
    "price": {
      "type": "number",
      "example": 4599.9
    },
    "stock": {
      "type": "integer",
      "example": 10
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 200, `application/json; charset=utf-8`)**

```json
{
  "id": 1,
  "name": "Notebook Dell Inspiron",
  "description": "Notebook 15\" i7, 16GB RAM, 512GB SSD",
  "price": 4599.9,
  "stock": 10,
  "createdAt": "2026-12-03T00:41:15.659Z"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT13 — `GET /products/{id}` → 400 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/products/abc",
  "headers": {}
}
```

**2. JSON Schema esperado (status 400)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 400, `application/json; charset=utf-8`)**

```json
{
  "error": "ValidationError",
  "message": "id deve ser um inteiro positivo"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta

---

### CT14 — `GET /products/{id}` → 404 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/products/9999",
  "headers": {}
}
```

**2. JSON Schema esperado (status 404)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 404, `application/json; charset=utf-8`)**

```json
{
  "error": "NotFoundError",
  "message": "Produto 9999 não encontrado"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta

---

### CT15 — `POST /purchases` → 201 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Content-Type": "application/json",
    "Authorization": "Bearer <token julio@email.com>"
  },
  "body": {
    "items": [
      {
        "productId": 2,
        "quantity": 2
      },
      {
        "productId": 3,
        "quantity": 1
      }
    ],
    "paymentMethod": "pix"
  }
}
```

**2. JSON Schema esperado (status 201)**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "userId": {
      "type": "integer"
    },
    "items": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "productId": {
            "type": "integer"
          },
          "name": {
            "type": "string"
          },
          "unitPrice": {
            "type": "number"
          },
          "quantity": {
            "type": "integer"
          },
          "subtotal": {
            "type": "number"
          }
        }
      }
    },
    "total": {
      "type": "number",
      "example": 1099.8
    },
    "paymentMethod": {
      "type": "string",
      "enum": [
        "pix",
        "credit_card",
        "debit_card",
        "boleto"
      ]
    },
    "status": {
      "type": "string",
      "example": "completed"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 201, `application/json; charset=utf-8`)**

```json
{
  "id": 4,
  "userId": 1,
  "items": [
    {
      "productId": 2,
      "name": "Mouse Logitech MX Master 3",
      "unitPrice": 549.9,
      "quantity": 2,
      "subtotal": 1099.8
    },
    {
      "productId": 3,
      "name": "Teclado Mecânico Keychron K2",
      "unitPrice": 699,
      "quantity": 1,
      "subtotal": 699
    }
  ],
  "total": 1798.8,
  "paymentMethod": "pix",
  "status": "completed",
  "createdAt": "2026-12-03T00:42:42.407Z"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT16 — `POST /purchases` → 400 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Content-Type": "application/json",
    "Authorization": "Bearer <token julio@email.com>"
  },
  "body": {
    "items": [],
    "paymentMethod": "dinheiro"
  }
}
```

**2. JSON Schema esperado (status 400)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 400, `application/json; charset=utf-8`)**

```json
{
  "error": "ValidationError",
  "message": "Dados de compra inválidos",
  "details": [
    "items deve ser uma lista com ao menos um produto",
    "paymentMethod deve ser um de: pix, credit_card, debit_card, boleto"
  ]
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT17 — `POST /purchases` → 401 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Content-Type": "application/json",
    "Authorization": "Bearer token.invalido.123"
  },
  "body": {
    "items": [
      {
        "productId": 2,
        "quantity": 1
      }
    ],
    "paymentMethod": "pix"
  }
}
```

**2. JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 401, `application/json; charset=utf-8`)**

```json
{
  "error": "UnauthorizedError",
  "message": "Token inválido"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta

---

### CT18 — `POST /purchases` → 404 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Content-Type": "application/json",
    "Authorization": "Bearer <token julio@email.com>"
  },
  "body": {
    "items": [
      {
        "productId": 9999,
        "quantity": 1
      }
    ],
    "paymentMethod": "pix"
  }
}
```

**2. JSON Schema esperado (status 404)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 404, `application/json; charset=utf-8`)**

```json
{
  "error": "NotFoundError",
  "message": "Produto(s) não encontrado(s): 9999"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta

---

### CT19 — `POST /purchases` → 422 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Content-Type": "application/json",
    "Authorization": "Bearer <token julio@email.com>"
  },
  "body": {
    "items": [
      {
        "productId": 6,
        "quantity": 1
      }
    ],
    "paymentMethod": "pix"
  }
}
```

**2. JSON Schema esperado (status 422)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 422, `application/json; charset=utf-8`)**

```json
{
  "error": "UnprocessableError",
  "message": "Estoque insuficiente para um ou mais produtos",
  "details": [
    {
      "productId": 6,
      "requested": 1,
      "available": 0
    }
  ]
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT20 — `GET /purchases` → 200 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Authorization": "Bearer <token julio@email.com>"
  }
}
```

**2. JSON Schema esperado (status 200)**

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer"
      },
      "userId": {
        "type": "integer"
      },
      "items": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "productId": {
              "type": "integer"
            },
            "name": {
              "type": "string"
            },
            "unitPrice": {
              "type": "number"
            },
            "quantity": {
              "type": "integer"
            },
            "subtotal": {
              "type": "number"
            }
          }
        }
      },
      "total": {
        "type": "number",
        "example": 1099.8
      },
      "paymentMethod": {
        "type": "string",
        "enum": [
          "pix",
          "credit_card",
          "debit_card",
          "boleto"
        ]
      },
      "status": {
        "type": "string",
        "example": "completed"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 200, `application/json; charset=utf-8`)**

```json
[
  {
    "id": 1,
    "userId": 1,
    "items": [
      {
        "productId": 1,
        "name": "Notebook Dell Inspiron",
        "unitPrice": 4599.9,
        "quantity": 1,
        "subtotal": 4599.9
      },
      {
        "productId": 2,
        "name": "Mouse Logitech MX Master 3",
        "unitPrice": 549.9,
        "quantity": 1,
        "subtotal": 549.9
      }
    ],
    "total": 5149.8,
    "paymentMethod": "pix",
    "status": "completed",
    "createdAt": "2026-12-03T00:41:15.659Z"
  },
  {
    "id": 2,
    "userId": 1,
    "items": [
      {
        "productId": 5,
        "name": "Headset HyperX Cloud II",
        "unitPrice": 499.9,
        "quantity": 2,
        "subtotal": 999.8
      }
    ],
    "total": 999.8,
    "paymentMethod": "credit_card",
    "status": "completed",
    "createdAt": "2026-12-03T00:41:15.659Z"
  },
  {
    "id": 4,
    "userId": 1,
    "items": [
      {
        "productId": 2,
        "name": "Mouse Logitech MX Master 3",
        "unitPrice": 549.9,
        "quantity": 2,
        "subtotal": 1099.8
      },
      {
        "productId": 3,
        "name": "Teclado Mecânico Keychron K2",
        "unitPrice": 699,
        "quantity": 1,
        "subtotal": 699
      }
    ],
    "total": 1798.8,
    "paymentMethod": "pix",
    "status": "completed",
    "createdAt": "2026-12-03T00:42:42.407Z"
  }
]
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT21 — `GET /purchases` → 401 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases",
  "headers": {}
}
```

**2. JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 401, `application/json; charset=utf-8`)**

```json
{
  "error": "UnauthorizedError",
  "message": "Token de autenticação não informado"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta

---

### CT22 — `GET /purchases/{id}` → 200 — ✅ PASSOU

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases/1",
  "headers": {
    "Authorization": "Bearer <token julio@email.com>"
  }
}
```

**2. JSON Schema esperado (status 200)**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "userId": {
      "type": "integer"
    },
    "items": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "productId": {
            "type": "integer"
          },
          "name": {
            "type": "string"
          },
          "unitPrice": {
            "type": "number"
          },
          "quantity": {
            "type": "integer"
          },
          "subtotal": {
            "type": "number"
          }
        }
      }
    },
    "total": {
      "type": "number",
      "example": 1099.8
    },
    "paymentMethod": {
      "type": "string",
      "enum": [
        "pix",
        "credit_card",
        "debit_card",
        "boleto"
      ]
    },
    "status": {
      "type": "string",
      "example": "completed"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 200, `application/json; charset=utf-8`)**

```json
{
  "id": 1,
  "userId": 1,
  "items": [
    {
      "productId": 1,
      "name": "Notebook Dell Inspiron",
      "unitPrice": 4599.9,
      "quantity": 1,
      "subtotal": 4599.9
    },
    {
      "productId": 2,
      "name": "Mouse Logitech MX Master 3",
      "unitPrice": 549.9,
      "quantity": 1,
      "subtotal": 549.9
    }
  ],
  "total": 5149.8,
  "paymentMethod": "pix",
  "status": "completed",
  "createdAt": "2026-12-03T00:41:15.659Z"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.


---

### CT23 — `GET /purchases/{id}` → 400 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases/abc",
  "headers": {
    "Authorization": "Bearer <token julio@email.com>"
  }
}
```

**2. JSON Schema esperado (status 400)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 400, `application/json; charset=utf-8`)**

```json
{
  "error": "ValidationError",
  "message": "id deve ser um inteiro positivo"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta

---

### CT24 — `GET /purchases/{id}` → 401 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases/1",
  "headers": {}
}
```

**2. JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 401, `application/json; charset=utf-8`)**

```json
{
  "error": "UnauthorizedError",
  "message": "Token de autenticação não informado"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta

---

### CT25 — `GET /purchases/{id}` → 403 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases/1",
  "headers": {
    "Authorization": "Bearer <token maria@email.com>"
  }
}
```

**2. JSON Schema esperado (status 403)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 403, `application/json; charset=utf-8`)**

```json
{
  "error": "ForbiddenError",
  "message": "Você não tem permissão para acessar esta compra"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta

---

### CT26 — `GET /purchases/{id}` → 404 — ✅ PASSOU (com aviso)

**1. Requisição enviada**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases/9999",
  "headers": {
    "Authorization": "Bearer <token julio@email.com>"
  }
}
```

**2. JSON Schema esperado (status 404)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "example": "ValidationError"
    },
    "message": {
      "type": "string",
      "example": "Dados de compra inválidos"
    },
    "details": {
      "oneOf": [
        {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        {
          "type": "array",
          "items": {
            "type": "object"
          }
        }
      ]
    }
  }
}
```

**3. JSON recebido no corpo da resposta (status 404, `application/json; charset=utf-8`)**

```json
{
  "error": "NotFoundError",
  "message": "Compra 9999 não encontrada"
}
```

**4. Possíveis erros identificados**

- Nenhum erro: a resposta está em conformidade com o schema.
- ⚠️ $: propriedade documentada "details" não veio na resposta
