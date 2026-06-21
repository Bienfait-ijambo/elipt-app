import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { User } from '../entities/user.entity';
import { RegisterDto, LoginDto, JwtPayload } from '../dto/auth.dto';
import { RedisService } from '../redis/redis.service';

/**
 * AuthService — core business logic for identity.
 *
 * Responsibilities (SRP):
 *  - register: hash password, persist user
 *  - login: verify credentials, issue JWT, store session in Redis
 *  - validateToken: verify a JWT and return the payload (used by gRPC)
 *
 * Open/Closed: new auth mechanisms can be added without modifying this class
 * by introducing new strategies/providers.
 */
@Injectable()
export class AuthService {
  private readonly sessionTtlSeconds: number;

  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    private readonly jwt: JwtService,
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {
    // Parse "1h" / "60s" / "3600" into seconds for Redis TTL.
    this.sessionTtlSeconds = this.parseExpiry(
      this.config.get<string>('auth.jwt.expiresIn') || '1h',
    );
  }

  /** Register a new user. Throws ConflictException if the email is taken. */
  async register(dto: RegisterDto): Promise<{ id: string; email: string }> {
    const existing = await this.users.findOne({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = this.users.create({ email: dto.email, password: passwordHash });
    const saved = await this.users.save(user);

    return { id: saved.id, email: saved.email };
  }

  /** Authenticate a user and return a signed JWT. */
  async login(dto: LoginDto): Promise<{ accessToken: string }> {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.email = :email', { email: dto.email })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: JwtPayload = { sub: user.id, email: user.email };
    const accessToken = await this.jwt.signAsync(payload);

    // Store an active session in Redis (keyed by user id).
    await this.redis.setSession(
      `session:${user.id}`,
      accessToken,
      this.sessionTtlSeconds,
    );

    // Broadcast a login event (consumers can react via pub/sub).
    await this.redis.publish(
      'auth:events',
      JSON.stringify({ event: 'login', userId: user.id, email: user.email }),
    );

    return { accessToken };
  }

  /** Validate a JWT and return its payload. Used by the gRPC controller. */
  async validateToken(token: string): Promise<{
    valid: boolean;
    userId: string;
    email: string;
    message?: string;
  }> {
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      // Confirm the session is still active in Redis.
      const session = await this.redis.getSession(`session:${payload.sub}`);
      if (!session) {
        return {
          valid: false,
          userId: '',
          email: '',
          message: 'Session expired or revoked',
        };
      }
      return { valid: true, userId: payload.sub, email: payload.email };
    } catch (err) {
      return {
        valid: false,
        userId: '',
        email: '',
        message: err instanceof Error ? err.message : 'Invalid token',
      };
    }
  }

  /** Parse a JWT expiry like "1h", "60s", "7d", or a raw number into seconds. */
  private parseExpiry(expiresIn: string): number {
    const match = /^(\d+)([smhd])?$/.exec(expiresIn.trim());
    if (!match) return 3600;
    const value = parseInt(match[1], 10);
    const unit = match[2] || 's';
    const multipliers: Record<string, number> = {
      s: 1,
      m: 60,
      h: 3600,
      d: 86400,
    };
    return value * (multipliers[unit] ?? 1);
  }
}