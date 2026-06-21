import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AuthGrpcController } from './auth.grpc.controller';
import { JwtStrategy } from './jwt.strategy';
import { User } from '../entities/user.entity';
import { RedisModule } from '../redis/redis.module';

/**
 * AuthModule — aggregates everything related to authentication.
 * Exports AuthService so other modules (or the gRPC layer) can reuse it.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('auth.jwt.secret'),
        signOptions: { expiresIn: config.get<string>('auth.jwt.expiresIn') },
      }),
    }),
    RedisModule,
  ],
  controllers: [AuthController, AuthGrpcController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}