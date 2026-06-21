# Module: finance
> Auto-maintained by the coding agent.
> Last updated: 2026-06-21T19:10:21.815Z

## Overview
*Not yet analyzed*

## Key Files
*Not yet identified*

## Exports & API Surface
**REST (HTTP :3002) — all require `Authorization: Bearer <accessToken>`**
- `POST /budgets` — create; body `{ name, amount, date, type }` → Budget (201)
- `GET /budgets` — search/list; query: `name`, `type`, `fromDate`, `toDate`, `page` (def 1), `limit` (def 20) → `{ items, total, page, limit }`
- `GET /budgets/:id` — get one → Budget (200) | 404
- `PATCH /budgets/:id` — update; body (any of name/amount/date/type) → Budget (200) | 404
- `DELETE /budgets/:id` — delete → `{ deleted: true, id }` (200) | 404

**gRPC (port 50052, package `finance`, service `FinanceService`)** — `Ping` health check.

Swagger UI: `http://localhost:3002/docs`


## Patterns & Conventions
*Not yet observed*

## Dependencies
*Not yet mapped*

## Known Issues
*None recorded*
ent`: wraps gRPC client, `validateToken(token)` → AuthTokenPayload (handles errors gracefully).
- `finance-service/src/auth/auth-client.module.ts` — registers `AUTH_PACKAGE` gRPC client (ClientsModule.registerAsync) + provides `JwtAuthGuard` as global `APP_GUARD`.
- `finance-service/src/auth/jwt-auth.guard.ts` — `JwtAuthGuard`: skips `@Public()`, extracts Bearer token, calls gRPC validateToken, attaches `req.user = { id, email }`.
- `finance-service/src/auth/public.decorator.ts` — `@Public()` decorator + `IS_PUBLIC_KEY`.
- `finance-service/src/finance/finance.service.ts` — CRUD + search, per-user scoped, publishes `finance:events`.
- `finance-service/src/finance/finance.controller.ts` — REST: `POST/GET/PATCH/DELETE /budgets`.
- `finance-service/src/finance/finance.module.ts` — TypeOrmModule(Budget) + RedisModule + FinanceController/Service.
- `finance-service/src/redis/redis.service.ts` + `redis.module.ts` — ioredis pub/sub wrapper (global).


## Exports & API Surface
*Not yet documented*

## Patterns & Conventions
*Not yet observed*

## Dependencies
*Not yet mapped*

## Known Issues
*None recorded*
