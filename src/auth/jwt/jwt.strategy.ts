import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import { UsersService } from '../../users/users.service';
import { JwtPayload } from './payload.interface';
import { ConfigService } from '@nestjs/config';

export const extractJwtToken = (request: Request): string | null => {
  // 1. Check Authorization header first (handles "Bearer <token>", "Bearer Bearer <token>", or raw "<token>")
  const authHeader = request?.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.trim().length > 0) {
    const cleaned = authHeader
      .trim()
      .replace(/^(Bearer\s+)+/i, '')
      .replace(/^["']|["']$/g, '')
      .trim();
    if (cleaned) {
      return cleaned;
    }
  }

  // 2. Check x-access-token header
  const xAccessToken = request?.headers?.['x-access-token'];
  if (typeof xAccessToken === 'string' && xAccessToken.trim().length > 0) {
    return xAccessToken.trim().replace(/^["']|["']$/g, '');
  }

  // 3. Check cookies (Authentication, jwt for Swagger CookieAuth, access_token, accessToken)
  const cookieToken =
    request?.cookies?.Authentication ||
    request?.cookies?.jwt ||
    request?.cookies?.access_token ||
    request?.cookies?.accessToken ||
    null;

  if (typeof cookieToken === 'string' && cookieToken.trim().length > 0) {
    return cookieToken.trim().replace(/^(Bearer\s+)+/i, '').replace(/^["']|["']$/g, '');
  }

  return null;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  static readonly extractJwtToken = extractJwtToken;
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
  ) {
    const jwtSecret = configService.get<string>('JWT_SECRET')?.trim();
    if (!jwtSecret) {
      throw new Error('JWT_SECRET is not defined');
    }

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        extractJwtToken,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: jwtSecret,
    });
  }

  async validate(payload: JwtPayload): Promise<any> {
    try {
      const user = await this.usersService.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedException('Authenticated user no longer exists');
      }
      return {
        sub: payload.sub,
        id: payload.sub,
        ...user,
      };
    } catch (error: any) {
      this.logger.warn(
        `JWT user lookup failed for sub=${payload?.sub}: ${error?.message || error}`,
      );
      throw new UnauthorizedException(
        error?.message || 'Authenticated user not found in database (please sign in again)',
      );
    }
  }
}
