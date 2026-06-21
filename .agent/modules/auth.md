# Module: auth
> Auto-maintained by the coding agent.
> Last updated: 2026-06-21T19:10:05.716Z

## Overview
*Not yet analyzed*

## Key Files
*Not yet identified*

## Exports & API Surface
*Not yet documented*

## Patterns & Conventions
*Not yet observed*

## Dependencies
*Not yet mapped*

## Known Issues
- `synchronize: true` is enabled in app.module.ts — fine for dev, must be disabled + migrations used in production.
- `JWT_SECRET` default in .env is a placeholder — MUST be changed in production.
- gRPC proto path resolved via `join(__dirname, '..', 'proto', 'auth.proto')` — relies on the `proto/` folder being present at the repo root and mounted into the container (docker-compose volume `./proto:/app/proto:ro`).

 + expiresIn from ConfigService.
- Global ValidationPipe with whitelist + transform.


## Dependencies
*Not yet mapped*

## Known Issues
*None recorded*
 in Redis, publishes `auth:events` login.
- `auth-service/src/auth/auth.controller.ts` — REST: `POST /auth/register`, `POST /auth/login`.
- `auth-service/src/auth/auth.grpc.controller.ts` — gRPC: `AuthService.ValidateToken` (GrpcMethod).
- `auth-service/src/auth/jwt.strategy.ts` — Passport JWT strategy (for AuthService's own protected routes if added).
- `auth-service/src/auth/auth.module.ts` — wires TypeOrm(User), PassportModule, JwtModule.registerAsync, RedisModule.
- `auth-service/src/redis/redis.service.ts` — ioredis wrapper: setSession/getSession/deleteSession, publish/subscribe.
- `auth-service/src/redis/redis.module.ts` — @Global module exporting RedisService.


## Exports & API Surface
*Not yet documented*

## Patterns & Conventions
*Not yet observed*

## Dependencies
*Not yet mapped*

## Known Issues
*None recorded*
