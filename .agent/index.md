

## Key Conventions
- **Microservice isolation**: each service has its own PostgreSQL DB; no shared schema. Redis is the only shared state.
- **Auth delegation**: FinanceService NEVER verifies JWT itself — it calls AuthService.ValidateToken over gRPC. JWT secret stays in AuthService only.
- **Config**: each service uses `registerAs()` typed config (`authConfig`, `financeConfig`) loaded via `ConfigModule.forRoot({ load: [...] })` (global).
- **TypeORM**: `forRootAsync` with `useFactory` reading ConfigService; `synchronize: true` for dev (disable + use migrations in prod).
- **DTOs**: `class-validator` decorators + global `ValidationPipe({ whitelist: true, transform: true })`.
- **gRPC**: services expose a gRPC microservice (`app.connectMicroservice`) alongside HTTP. Proto files mounted read-only into containers at `/app/proto` via docker-compose volume.
- **Protection**: FinanceService uses a global `APP_GUARD` (`JwtAuthGuard`); routes can opt out with `@Public()`.
- **Per-user data isolation**: FinanceService scopes all queries by `userId` from `req.user` (set by the guard).
- **Redis pub/sub**: `auth:events` (login) and `finance:events` (budget.created/updated/deleted) channels.
- **Naming**: snake_case DB columns via `@Column({ name: '...' })`, camelCase TS fields. UUID primary keys.
- **No `npm install` run by agent** — dependencies only declared in package.json; Docker build installs in-container.
