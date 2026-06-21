import { Inject, Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientGrpc } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';

import { AuthTokenPayload } from '../dto/budget.dto';

/**
 * Interface describing the AuthService gRPC client surface.
 * Must match proto/auth.proto AuthService service.
 */
interface AuthServiceClient {
  validateToken(data: { token: string }): any;
}

/**
 * AuthGrpcClient — wraps the gRPC client that calls AuthService.ValidateToken.
 *
 * The FinanceService never verifies JWTs itself; it delegates to AuthService
 * over gRPC (true microservice separation of concerns). This class isolates
 * the gRPC transport details behind a simple `validateToken` method.
 */
@Injectable()
export class AuthGrpcClient implements OnModuleInit {
  private readonly logger = new Logger(AuthGrpcClient.name);
  private authService: AuthServiceClient;

  constructor(
    @Inject('AUTH_PACKAGE') private readonly client: ClientGrpc,
    private readonly config: ConfigService,
  ) {}

  onModuleInit(): void {
    this.authService = this.client.getService<AuthServiceClient>('AuthService');
    this.logger.log(
      `AuthGrpcClient ready -> ${this.config.get<string>('finance.authGrpcUrl')}`,
    );
  }

  /** Validate a JWT via AuthService gRPC. Returns the decoded payload. */
  async validateToken(token: string): Promise<AuthTokenPayload> {
    try {
      const result = await lastValueFrom(
        this.authService.validateToken({ token }),
      );
      return result as AuthTokenPayload;
    } catch (err) {
      this.logger.error(`gRPC validateToken failed: ${(err as Error).message}`);
      return {
        valid: false,
        userId: '',
        email: '',
        message: 'Auth service unavailable',
      };
    }
  }
}