import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';

/**
 * DTO for the register endpoint.
 */
export class RegisterDto {
  @IsEmail({}, { message: 'A valid email is required' })
  email: string;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  @MaxLength(72, { message: 'Password must not exceed 72 characters' })
  password: string;
}

/**
 * DTO for the login endpoint.
 */
export class LoginDto {
  @IsEmail({}, { message: 'A valid email is required' })
  email: string;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password: string;
}

/**
 * Payload returned by AuthService.ValidateToken gRPC method.
 * Mirrors the proto ValidateTokenResponse message.
 */
export interface TokenPayload {
  valid: boolean;
  userId: string;
  email: string;
  message?: string;
}

/**
 * Shape of the decoded JWT (internal use).
 */
export interface JwtPayload {
  sub: string;
  email: string;
  iat?: number;
  exp?: number;
}