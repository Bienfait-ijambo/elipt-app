import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { authConfig } from './config/auth.config';
import { AuthModule } from './auth/auth.module';
import { RedisModule } from './redis/redis.module';
import { User } from './entities/user.entity';

/**
 * AppModule — root module for AuthService.
 * Wires configuration, TypeORM (AuthService's own DB) and feature modules.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [authConfig],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('auth.db.host'),
        port: config.get<number>('auth.db.port'),
        username: config.get<string>('auth.db.user'),
        password: config.get<string>('auth.db.password'),
        database: config.get<string>('auth.db.name'),
        entities: [User],
        synchronize: true, // dev convenience; disable in production
        autoLoadEntities: true,
      }),
    }),
    RedisModule,
    AuthModule,
  ],
})
export class AppModule {}