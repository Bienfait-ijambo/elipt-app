import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { join } from 'path';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module';

/**
 * FinanceService bootstrap.
 *
 * Listens on:
 *  - HTTP (REST + Swagger UI) -> FINANCE_SERVICE_HTTP_PORT (default 3002)
 *  - gRPC                     -> FINANCE_SERVICE_GRPC_PORT (default 50052)
 *
 * All REST routes are protected by the global JwtAuthGuard, which validates
 * tokens by calling AuthService.ValidateToken over gRPC.
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const httpPort = config.get<number>('finance.httpPort') || 3002;
  const grpcPort = config.get<number>('finance.grpcPort') || 50052;

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true }),
  );
  app.enableCors();

  // ---- Swagger / OpenAPI ----
  const swaggerConfig = new DocumentBuilder()
    .setTitle('FinanceService API')
    .setDescription(
      'Finance microservice — BudgetTable CRUD with search. ' +
        'All endpoints are JWT-protected (validated via AuthService gRPC).',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  // ---- gRPC microservice (Ping/health) ----
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: 'finance',
      protoPath: join(__dirname, '..', 'proto', 'finance.proto'),
      url: `0.0.0.0:${grpcPort}`,
    },
  });

  await app.startAllMicroservices();
  await app.listen(httpPort);

  Logger.log(
    `FinanceService HTTP listening on http://0.0.0.0:${httpPort} (docs at /docs)`,
    'Bootstrap',
  );
  Logger.log(
    `FinanceService gRPC listening on 0.0.0.0:${grpcPort}`,
    'Bootstrap',
  );
  Logger.log(
    `Validating tokens via AuthService gRPC at ${config.get<string>(
      'finance.authGrpcUrl',
    )}`,
    'Bootstrap',
  );
}

bootstrap();