import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { join } from 'path';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module';

/**
 * AuthService bootstrap.
 *
 * The service listens on TWO transports:
 *  - HTTP (REST + Swagger UI)  -> AUTH_SERVICE_HTTP_PORT (default 3001)
 *  - gRPC                       -> AUTH_SERVICE_GRPC_PORT (default 50051)
 *
 * FinanceService calls the gRPC ValidateToken method to protect its endpoints.
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const httpPort = config.get<number>('auth.httpPort') || 3001;
  const grpcPort = config.get<number>('auth.grpcPort') || 50051;

  // Global validation pipe for incoming DTOs.
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true }),
  );
  app.enableCors();

  // ---- Swagger / OpenAPI ----
  const swaggerConfig = new DocumentBuilder()
    .setTitle('AuthService API')
    .setDescription('Authentication microservice — register & login (JWT + bcrypt)')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  // ---- gRPC microservice ----
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: 'auth',
      protoPath: join(__dirname, '..', 'proto', 'auth.proto'),
      url: `0.0.0.0:${grpcPort}`,
    },
  });

  await app.startAllMicroservices();
  await app.listen(httpPort);

  Logger.log(
    `AuthService HTTP listening on http://0.0.0.0:${httpPort} (docs at /docs)`,
    'Bootstrap',
  );
  Logger.log(
    `AuthService gRPC listening on 0.0.0.0:${grpcPort}`,
    'Bootstrap',
  );
}

bootstrap();