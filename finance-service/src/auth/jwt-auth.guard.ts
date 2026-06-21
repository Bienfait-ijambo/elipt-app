import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './public.decorator';

import { AuthGrpcClient } from '../grpc/auth-grpc.client';

/**
 * JwtAuthGuard — protects FinanceService endpoints.
 *
 * Flow:
 *  1. Skip if route is marked @Public().
 *  2. Extract the Bearer token from the Authorization header.
 *  3. Call AuthService.ValidateToken over gRPC (delegated verification).
 *  4. On success, attach { id, email } to request.user so controllers
 *     can scope data per user.
 *
 * This keeps JWT verification logic in AuthService only (SRP) and lets
 * FinanceService stay decoupled from the JWT secret.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly authClient: AuthGrpcClient,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or malformed Authorization header');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const payload = await this.authClient.validateToken(token);

    if (!payload.valid) {
      throw new UnauthorizedException(payload.message || 'Invalid token');
    }

    // Attach the authenticated user to the request for downstream use.
    request.user = { id: payload.userId, email: payload.email };
    return true;
  }
}