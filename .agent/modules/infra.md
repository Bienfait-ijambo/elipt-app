# Module: infra
> Auto-maintained by the coding agent.
> Last updated: 2026-06-21T19:10:33.136Z

## Overview
*Not yet analyzed*

## Key Files
- `docker-compose.yml` — root orchestration. Networks: `micro-net` (bridge). Volumes: `auth-db-data`, `finance-db-data`, `redis-data`. Healthchecks on dbs + redis; `depends_on` with `condition: service_healthy` for correct startup order. Mounts `./proto:/app/proto:ro` into both services.
- `.env` / `.env.example` — all environment variables (DB creds, Redis, ports, JWT secret/expiry, AUTH_GRPC_URL).
- `.gitignore` — ignores node_modules, dist, .env, .agent/graph.json, etc.
- `proto/auth.proto` — gRPC contract: `package auth`, `service AuthService { rpc ValidateToken(...) }`.
- `proto/finance.proto` — gRPC contract: `package finance`, `service FinanceService { rpc Ping(...) }`.
- `auth-service/Dockerfile` + `finance-service/Dockerfile` — multi-stage (builder → production) Node 20-alpine; expose HTTP + gRPC ports.
- `auth-service/.dockerignore` + `finance-service/.dockerignore`.


## Exports & API Surface
*Not yet documented*

## Patterns & Conventions
*Not yet observed*

## Dependencies
*Not yet mapped*

## Known Issues
*None recorded*
