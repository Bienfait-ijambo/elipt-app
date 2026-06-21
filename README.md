# 💰 Finance Microservices App

A SOLID, microservice-based application built with **NestJS / TypeScript**, **PostgreSQL / TypeORM**, **Redis**, and **gRPC**, orchestrated with **Docker Compose**.

It is composed of two independent microservices:

| Microservice      | Responsibility                                                        | HTTP Port | gRPC Port |
| ----------------- | --------------------------------------------------------------------- | --------- | --------- |
| **AuthService**   | User registration & login (JWT + bcrypt), token validation via gRPC  | `3001`    | `50051`   |
| **FinanceService**| BudgetTable CRUD + search, all endpoints JWT-protected               | `3002`    | `50052`   |

Redis is shared and used for **sessions** (AuthService) and **pub/sub** event broadcasting (both services).

---

## 🧱 Architecture

```
                        ┌──────────────────────────────┐
                        │           Client             │
                        └──────────────┬───────────────┘
                                       │ HTTP (REST + JWT)
                 ┌─────────────────────┴──────────────────────┐
                 ▼                                            ▼
        ┌──────────────────┐  gRPC ValidateToken   ┌──────────────────────┐
        │  AuthService     │ ◀──────────────────── │  FinanceService      │
        │  (HTTP + gRPC)   │                       │  (HTTP + gRPC client)│
        └────────┬─────────┘                       └──────────┬───────────┘
                 │                                            │
       ┌─────────┴─────────┐                       ┌──────────┴───────────┐
       │  auth-db (PG)     │                       │  finance-db (PG)     │
       └───────────────────┘                       └──────────────────────┘
                 │                                            │
                 └────────────────► redis ◀──────────────────┘
                              (sessions + pub/sub)
```

### SOLID principles applied

- **Single Responsibility**: each class has one job — `AuthService` (identity logic), `AuthGrpcClient` (gRPC transport), `JwtAuthGuard` (route protection), `FinanceService` (budget logic), `RedisService` (cache/pub-sub).
- **Open/Closed**: new auth mechanisms or budget types can be added without modifying existing classes (enums, strategies, providers).
- **Liskov / Interface Segregation**: gRPC clients depend on interfaces (`AuthServiceClient`) that mirror the proto contract.
- **Dependency Inversion**: FinanceService depends on `AuthGrpcClient` (abstraction) rather than a concrete JWT verifier — the JWT secret never leaves AuthService.

### Microservice separation

- Each service has **its own PostgreSQL database** (no shared schema).
- FinanceService **never verifies JWTs itself** — it delegates to AuthService over gRPC (`ValidateToken`), keeping the JWT secret isolated.
- Redis is the only shared state (sessions + pub/sub).

---

## 🛠 Tech Stack

- **NestJS** 10 + **TypeScript** 5
- **TypeORM** + **PostgreSQL** 15
- **Redis** 7 (sessions + pub/sub) via **ioredis**
- **gRPC** (`@grpc/grpc-js` + `@grpc/proto-loader`) via `@nestjs/microservices`
- **JWT** (`@nestjs/jwt`) + **bcrypt** for password hashing
- **class-validator / class-transformer** for DTO validation
- **Swagger / OpenAPI** for API docs
- **Docker / Docker Compose** for orchestration

---

## ✅ Prerequisites

- [Docker](https://www.docker.com/) & Docker Compose (recommended)
- Node.js 20+ and npm (only for local/manual runs)

---

## 🚀 Quick Start (Docker Compose)

> ⚠️ **Note:** Dependencies are declared in each service's `package.json` but **not installed** in this repository. The Docker build runs `npm install` inside the container, so no local install is required for the Docker flow.

```bash
# 1. Copy the example environment file and adjust if needed
cp .env.example .env

# 2. Build and start everything (databases, redis, both services)
docker-compose up --build
```

Once running:

- AuthService REST:        http://localhost:3001
- AuthService Swagger UI:  http://localhost:3001/docs
- FinanceService REST:     http://localhost:3002
- FinanceService Swagger UI: http://localhost:3002/docs

---

## 🧑‍💻 Manual / Local Development

If you prefer to run services outside Docker:

```bash
# AuthService
cd auth-service
npm install
npm run start:dev     # http://localhost:3001, grpc://localhost:50051

# FinanceService (in another terminal)
cd finance-service
npm install
npm run start:dev     # http://localhost:3002, grpc://localhost:50052
```

You still need PostgreSQL and Redis reachable (use the `.env` values or point the env vars at `localhost`).

---

## 🔐 Environment Variables

All variables are defined in `.env` (see `.env.example`).

| Variable                    | Description                              | Default / Example            |
| --------------------------- | ---------------------------------------- | ---------------------------- |
| `AUTH_DB_HOST`              | Auth PostgreSQL host                     | `auth-db`                    |
| `AUTH_DB_PORT`              | Auth PostgreSQL port                     | `5432`                       |
| `AUTH_DB_USER`              | Auth DB user                             | `auth_user`                  |
| `AUTH_DB_PASSWORD`          | Auth DB password                         | `auth_password`              |
| `AUTH_DB_NAME`              | Auth DB name                             | `auth_db`                    |
| `FINANCE_DB_HOST`           | Finance PostgreSQL host                  | `finance-db`                 |
| `FINANCE_DB_PORT`           | Finance PostgreSQL port                  | `5432`                       |
| `FINANCE_DB_USER`           | Finance DB user                          | `finance_user`               |
| `FINANCE_DB_PASSWORD`       | Finance DB password                      | `finance_password`           |
| `FINANCE_DB_NAME`           | Finance DB name                          | `finance_db`                 |
| `REDIS_HOST`                | Redis host                               | `redis`                      |
| `REDIS_PORT`                | Redis port                               | `6379`                       |
| `AUTH_SERVICE_HTTP_PORT`    | AuthService HTTP port                    | `3001`                       |
| `AUTH_SERVICE_GRPC_PORT`    | AuthService gRPC port                    | `50051`                      |
| `JWT_SECRET`                | JWT signing secret (**change in prod!**) | `super_secret_...`           |
| `JWT_EXPIRES_IN`            | JWT lifetime (`s`/`m`/`h`/`d`)           | `1h`                         |
| `FINANCE_SERVICE_HTTP_PORT` | FinanceService HTTP port                 | `3002`                       |
| `FINANCE_SERVICE_GRPC_PORT` | FinanceService gRPC port                 | `50052`                      |
| `AUTH_GRPC_URL`             | AuthService gRPC endpoint (for Finance)  | `auth-service:50051`         |

---

## 📡 AuthService API

Base URL: `http://localhost:3001/auth`
Swagger: `http://localhost:3001/docs`

### 1. Register a new user

`POST /auth/register`

**Body**

```json
{
  "email": "alice@example.com",
  "password": "secret123"
}
```

**Response `201 Created`**

```json
{
  "id": "a1b2c3d4-...",
  "email": "alice@example.com"
}
```

**Errors**

| Status | Reason                       |
| ------ | ---------------------------- |
| `400`  | Validation error             |
| `409`  | Email already registered     |

**cURL**

```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"secret123"}'
```

---

### 2. Login (obtain JWT)

`POST /auth/login`

**Body**

```json
{
  "email": "alice@example.com",
  "password": "secret123"
}
```

**Response `200 OK`**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Errors**

| Status | Reason              |
| ------ | ------------------- |
| `400`  | Validation error    |
| `401`  | Invalid credentials |

**cURL**

```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"secret123"}'
```

> On login, a session is stored in Redis (`session:<userId>`) with a TTL matching the JWT lifetime, and a `auth:events` login event is published via pub/sub.

---

## 📒 FinanceService API

Base URL: `http://localhost:3002/budgets`
Swagger: `http://localhost:3002/docs`

> 🔒 **All endpoints are protected.** Send the JWT obtained from `POST /auth/login` as a Bearer token:
> `Authorization: Bearer <accessToken>`
>
> Tokens are validated by calling **AuthService.ValidateToken** over gRPC.

### 1. Create a budget entry

`POST /budgets`

**Body**

```json
{
  "name": "Groceries",
  "amount": 120.50,
  "date": "2026-06-21",
  "type": "Expense"
}
```

`type` is one of: `Expense`, `Earning`, `Loan`.

**Response `201 Created`**

```json
{
  "id": "f0e1d2c3-...",
  "userId": "a1b2c3d4-...",
  "name": "Groceries",
  "amount": "120.50",
  "date": "2026-06-21",
  "type": "Expense",
  "createdAt": "2026-06-21T18:00:00.000Z",
  "updatedAt": "2026-06-21T18:00:00.000Z"
}
```

**cURL**

```bash
curl -X POST http://localhost:3002/budgets \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Groceries","amount":120.50,"date":"2026-06-21","type":"Expense"}'
```

---

### 2. Search / list budget entries

`GET /budgets`

**Query parameters** (all optional)

| Param      | Type    | Description                          |
| ---------- | ------- | ------------------------------------ |
| `name`     | string  | Partial, case-insensitive name match |
| `type`     | enum    | `Expense` \| `Earning` \| `Loan`     |
| `fromDate` | ISO date| Inclusive lower bound on `date`      |
| `toDate`   | ISO date| Inclusive upper bound on `date`      |
| `page`     | number  | Page number (default `1`)            |
| `limit`    | number  | Page size (default `20`)             |

**Response `200 OK`**

```json
{
  "items": [ { "id": "...", "name": "Groceries", "amount": "120.50", "date": "2026-06-21", "type": "Expense" } ],
  "total": 1,
  "page": 1,
  "limit": 20
}
```

**cURL**

```bash
# All expenses in June 2026, page 1
curl "http://localhost:3002/budgets?type=Expense&fromDate=2026-06-01&toDate=2026-06-30&page=1&limit=10" \
  -H "Authorization: Bearer <accessToken>"
```

---

### 3. Get a single budget entry

`GET /budgets/:id`

**Response `200 OK`** — the budget entry object.

**Errors**

| Status | Reason                              |
| ------ | ----------------------------------- |
| `401`  | Unauthorized / invalid token        |
| `404`  | Entry not found (or not owned by you)|

**cURL**

```bash
curl http://localhost:3002/budgets/f0e1d2c3-... \
  -H "Authorization: Bearer <accessToken>"
```

---

### 4. Update a budget entry

`PATCH /budgets/:id`

**Body** (all fields optional)

```json
{
  "amount": 135.00,
  "type": "Expense"
}
```

**Response `200 OK`** — the updated budget entry object.

**cURL**

```bash
curl -X PATCH http://localhost:3002/budgets/f0e1d2c3-... \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"amount":135.00}'
```

---

### 5. Delete a budget entry

`DELETE /budgets/:id`

**Response `200 OK`**

```json
{
  "deleted": true,
  "id": "f0e1d2c3-..."
}
```

**cURL**

```bash
curl -X DELETE http://localhost:3002/budgets/f0e1d2c3-... \
  -H "Authorization: Bearer <accessToken>"
```

---

## 🔁 gRPC Contracts

Proto files live in [`/proto`](./proto).

### `proto/auth.proto` — `AuthService`

```proto
service AuthService {
  rpc ValidateToken (ValidateTokenRequest) returns (ValidateTokenResponse);
}

message ValidateTokenRequest  { string token = 1; }
message ValidateTokenResponse {
  bool   valid   = 1;
  string userId  = 2;
  string email   = 3;
  string message = 4; // error description when valid == false
}
```

FinanceService's `JwtAuthGuard` extracts the Bearer token from incoming requests and calls `AuthService.ValidateToken` over gRPC. If `valid == true`, the user id/email are attached to `req.user` and the request proceeds; otherwise `401 Unauthorized` is returned.

### `proto/finance.proto` — `FinanceService`

A minimal `Ping` health-check RPC is defined for inter-service reachability. The primary surface is REST.

---

## 🧾 Redis Usage

| Purpose          | Service           | Details                                                    |
| ---------------- | ----------------- | ---------------------------------------------------------- |
| **Sessions**     | AuthService       | `session:<userId>` → JWT, TTL = `JWT_EXPIRES_IN`           |
| **Pub/Sub**      | AuthService       | Channel `auth:events` → `{ event: "login", ... }`          |
| **Pub/Sub**      | FinanceService    | Channel `finance:events` → `budget.created/updated/deleted`|

Other services can subscribe to `finance:events` to react to budget changes in real time.

---

## 🗂 Project Structure

```
.
├── .env / .env.example        # environment variables
├── .gitignore
├── docker-compose.yml         # orchestrates db, redis, both services
├── README.md
├── proto/
│   ├── auth.proto             # AuthService gRPC contract
│   └── finance.proto          # FinanceService gRPC contract
├── auth-service/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── nest-cli.json
│   └── src/
│       ├── main.ts            # HTTP + gRPC bootstrap, Swagger
│       ├── app.module.ts
│       ├── config/auth.config.ts
│       ├── entities/user.entity.ts
│       ├── dto/auth.dto.ts
│       ├── auth/
│       │   ├── auth.module.ts
│       │   ├── auth.service.ts        # register / login / validateToken
│       │   ├── auth.controller.ts     # REST: /auth/register, /auth/login
│       │   ├── auth.grpc.controller.ts# gRPC: AuthService.ValidateToken
│       │   └── jwt.strategy.ts
│       └── redis/
│           ├── redis.module.ts
│           └── redis.service.ts
└── finance-service/
    ├── Dockerfile
    ├── package.json
    ├── tsconfig.json
    ├── nest-cli.json
    └── src/
        ├── main.ts            # HTTP + gRPC bootstrap, Swagger
        ├── app.module.ts
        ├── config/finance.config.ts
        ├── entities/
        │   ├── budget.entity.ts
        │   └── budget-type.enum.ts
        ├── dto/budget.dto.ts
        ├── auth/
        │   ├── auth-client.module.ts  # gRPC client + global JwtAuthGuard
        │   ├── jwt-auth.guard.ts
        │   └── public.decorator.ts
        ├── grpc/
        │   └── auth-grpc.client.ts    # calls AuthService.ValidateToken
        ├── finance/
        │   ├── finance.module.ts
        │   ├── finance.service.ts     # CRUD + search (per-user scoped)
        │   └── finance.controller.ts  # REST: /budgets
        └── redis/
            ├── redis.module.ts
            └── redis.service.ts
```

---

## 🧪 End-to-End Example

```bash
# 1. Register
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"secret123"}'

# 2. Login -> save the token
TOKEN=$(curl -s -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"secret123"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0)).accessToken")

# 3. Create a budget entry
curl -X POST http://localhost:3002/budgets \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Salary","amount":3000,"date":"2026-06-21","type":"Earning"}'

# 4. Search your entries
curl "http://localhost:3002/budgets?type=Earning" \
  -H "Authorization: Bearer $TOKEN"
```

---

## ⚠️ Production Notes

- **Change `JWT_SECRET`** to a strong, random value.
- Set **`synchronize: false`** in both `app.module.ts` files and use TypeORM migrations.
- Enable TLS for gRPC and HTTPS for the HTTP servers.
- Add rate limiting and Helmet for HTTP hardening.
- Run Redis with authentication in production.

---

## 📜 License

MIT — provided as a reference implementation.