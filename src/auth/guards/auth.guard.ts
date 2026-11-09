import {
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtGuard extends AuthGuard('jwt') {
  private readonly logger = new Logger(JwtGuard.name);

  constructor() {
    super();
  }

  handleRequest<TUser = any>(
    err: any,
    user: any,
    info: any,
    context: ExecutionContext,
  ): TUser {
    if (err || !user) {
      const req = context.switchToHttp().getRequest();
      const hasAuthHeader = Boolean(req?.headers?.authorization);
      const hasCookie = Boolean(
        req?.cookies?.Authentication ||
          req?.cookies?.jwt ||
          req?.cookies?.access_token ||
          req?.cookies?.accessToken,
      );
      const reason =
        info?.message ||
        err?.message ||
        (!hasAuthHeader && !hasCookie
          ? 'No JWT token found in Authorization header or cookies'
          : 'Invalid or expired JWT token');

      this.logger.warn(
        `JWT auth failed for ${req?.method} ${req?.originalUrl || req?.url}: ${reason} (authHeader=${hasAuthHeader}, cookie=${hasCookie})`,
      );

      if (err instanceof UnauthorizedException) {
        throw err;
      }
      throw new UnauthorizedException(`Authentication failed: ${reason}`);
    }
    return user;
  }
}
