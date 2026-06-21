import { registerAs } from '@nestjs/config';

/**
 * Strongly-typed, validated configuration for AuthService.
 * All env vars are read once at bootstrap and injected via ConfigService.
 */
export interface AuthConfig {
  db: {
    host: string;
    port: number;
    user: string;
    password: string;
    name: string;
  };
  redis: {
    host: string;
    port: number;
  };
  httpPort: number;
  grpcPort: number;
  jwt: {
    secret: string;
    expiresIn: string;
  };
}

export const authConfig = registerAs('auth', (): AuthConfig => ({
  db: {
    host: process.env.AUTH_DB_HOST || 'localhost',
    port: parseInt(process.env.AUTH_DB_PORT || '5432', 10),
    user: process.env.AUTH_DB_USER || 'auth_user',
    password: process.env.AUTH_DB_PASSWORD || 'auth_password',
    name: process.env.AUTH_DB_NAME || 'auth_db',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
  },
  httpPort: parseInt(process.env.AUTH_SERVICE_HTTP_PORT || '3001', 10),
  grpcPort: parseInt(process.env.AUTH_SERVICE_GRPC_PORT || '50051', 10),
  jwt: {
    secret: process.env.JWT_SECRET || 'super_secret_change_me_in_production',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
}));