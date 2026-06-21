import { APP_GUARD } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { join } from 'path';

import { JwtAuthGuard } from './jwt-auth.guard';
import { AuthGrpcClient } from '../grpc/auth-grpc.client';

/**
 * AuthClientModule — registers the gRPC client for AuthService and
 * provides the JwtAuthGuard as a global APP_GUARD so every route is
 * protected by default unless explicitly marked @Public().
 */
@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'AUTH_PACKAGE',
        inject: [ConfigService],
        imports: [ConfigModule],
        useFactory: (config: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: 'auth',
            protoPath: join(__dirname, '..', 'proto', 'auth.proto'),
            url: config.get<string>('finance.authGrpcUrl'),
          },
        }),
      },
    ]),
  ],
  providers: [
    AuthGrpcClient,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
  exports: [AuthGrpcClient],
})
export class AuthClientModule {}