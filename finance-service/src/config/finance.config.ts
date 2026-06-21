import { registerAs } from '@nestjs/config';

/**
 * Strongly-typed, validated configuration for FinanceService.
 */
export interface FinanceConfig {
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
  authGrpcUrl: string; // e.g. auth-service:50051
}

export const financeConfig = registerAs('finance', (): FinanceConfig => ({
  db: {
    host: process.env.FINANCE_DB_HOST || 'localhost',
    port: parseInt(process.env.FINANCE_DB_PORT || '5432', 10),
    user: process.env.FINANCE_DB_USER || 'finance_user',
    password: process.env.FINANCE_DB_PASSWORD || 'finance_password',
    name: process.env.FINANCE_DB_NAME || 'finance_db',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
  },
  httpPort: parseInt(process.env.FINANCE_SERVICE_HTTP_PORT || '3002', 10),
  grpcPort: parseInt(process.env.FINANCE_SERVICE_GRPC_PORT || '50052', 10),
  authGrpcUrl: process.env.AUTH_GRPC_URL || 'auth-service:50051',
}));