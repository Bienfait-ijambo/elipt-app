import { SetMetadata } from '@nestjs/common';

/**
 * Marks a route as public (skips JwtAuthGuard).
 * Usage: @Public() on a controller method.
 */
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);