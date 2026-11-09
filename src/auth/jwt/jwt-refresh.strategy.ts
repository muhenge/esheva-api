
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { UsersService } from '../../users/users.service';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from './payload.interface';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
  ) {
    const jwtRefreshSecret = configService.get<string>('JWT_REFRESH_SECRET');
    if (!jwtRefreshSecret) {
      throw new Error('JWT_REFRESH_SECRET is not defined');
    }

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          return (
            request?.cookies?.['Refresh'] ||
            request?.cookies?.['refresh_token'] ||
            (request?.headers?.['x-refresh-token'] as string) ||
            null
          );
        },
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: jwtRefreshSecret,
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: JwtPayload): Promise<any> {
    const refreshToken =
      req.cookies?.['Refresh'] ||
      req.cookies?.['refresh_token'] ||
      (req.headers?.['x-refresh-token'] as string) ||
      (req.headers?.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.substring(7)
        : null);

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token not found');
    }
    const user = await this.usersService.getUserIfRefreshTokenMatches(refreshToken, payload.sub);
    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    return {
      sub: user.id || payload.sub,
      id: user.id || payload.sub,
      ...user,
    };
  }
}
