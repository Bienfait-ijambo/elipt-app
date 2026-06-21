import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { financeConfig } from './config/finance.config';
import { FinanceModule } from './finance/finance.module';
import { AuthClientModule } from './auth/auth-client.module';
import { RedisModule } from './redis/redis.module';
import { Budget } from './entities/budget.entity';

/**
 * AppModule — root module for FinanceService.
 * Wires configuration, TypeORM (FinanceService's own DB), the gRPC auth
 * client (with global JwtAuthGuard) and the Finance feature module.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [financeConfig],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('finance.db.host'),
        port: config.get<number>('finance.db.port'),
        username: config.get<string>('finance.db.user'),
        password: config.get<string>('finance.db.password'),
        database: config.get<string>('finance.db.name'),
        entities: [Budget],
        synchronize: true, // dev convenience; disable in production
        autoLoadEntities: true,
      }),
    }),
    RedisModule,
    AuthClientModule,
    FinanceModule,
  ],
})
export class AppModule {}