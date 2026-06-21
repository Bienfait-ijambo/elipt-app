import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

import { JwtPayload } from '../dto/auth.dto';

/**
 * JwtStrategy — used by Passport to extract and verify JWTs from the
 * Authorization: Bearer <token> header on AuthService's own protected
 * routes (if any are added later). The FinanceService validates tokens
 * via the gRPC ValidateToken method instead.
 *
 * Note: passport-jwt is an optional dependency. This strategy is only
 * instantiated if the AuthModule registers it — see auth.module.ts.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('auth.jwt.secret') || 'fallback_secret',
    });
  }

  async validate(payload: JwtPayload): Promise<JwtPayload> {
    if (!payload?.sub) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return { sub: payload.sub, email: payload.email };
  }
}