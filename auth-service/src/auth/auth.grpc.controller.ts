import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata, ServerUnaryCall } from '@grpc/grpc-js';

import { AuthService } from './auth.service';

/**
 * AuthGrpcController — implements the AuthService gRPC service defined in
 * proto/auth.proto. Other microservices (FinanceService) call ValidateToken
 * to verify JWTs issued by this AuthService.
 *
 * This is the microservice boundary; the HTTP AuthController is the REST
 * boundary. Both delegate to the same AuthService (single source of truth).
 */
@Controller()
export class AuthGrpcController {
  constructor(private readonly authService: AuthService) {}

  @GrpcMethod('AuthService', 'ValidateToken')
  async validateToken(
    data: { token: string },
    _metadata: Metadata,
    _call: ServerUnaryCall<any, any>,
  ): Promise<{
    valid: boolean;
    userId: string;
    email: string;
    message?: string;
  }> {
    return this.authService.validateToken(data.token);
  }
}