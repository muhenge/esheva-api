import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { User } from '../users/entities/user.entity';
import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt/jwt.strategy';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: UsersService;
  let jwtService: JwtService;
  let configService: ConfigService;

  const mockUser: Partial<User> = {
    id: 'some-uuid',
    phoneNumber: '+250788123456',
    password: 'hashed-password',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            validateUser: jest.fn(),
            setCurrentRefreshToken: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    usersService = module.get<UsersService>(UsersService);
    jwtService = module.get<JwtService>(JwtService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(authService).toBeDefined();
  });

  describe('login', () => {
    it('should return access and refresh tokens on successful login', async () => {
      const loginDto = { phoneNumber: '+250788123456', password: 'password' };
      jest.spyOn(usersService, 'validateUser').mockResolvedValue(mockUser);
      jest.spyOn(jwtService, 'sign').mockReturnValue('some-token');
      jest.spyOn(configService, 'get').mockReturnValue('3600');

      const result = await authService.login(loginDto);

      expect(usersService.validateUser).toHaveBeenCalledWith(loginDto.phoneNumber, loginDto.password);
      expect(result).toHaveProperty('accessTokenCookie');
      expect(result).toHaveProperty('refreshTokenCookie');
      expect(result.user).toEqual(mockUser);
    });

    it('should throw UnauthorizedException on failed login', async () => {
      const loginDto = { phoneNumber: '+250788123456', password: 'wrong-password' };
      jest.spyOn(usersService, 'validateUser').mockResolvedValue(undefined as any);

      await expect(authService.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('getNewAccessAndRefreshToken', () => {
    it('should return new access and refresh tokens', async () => {
      const userId = 'some-uuid';
      jest.spyOn(jwtService, 'sign').mockReturnValue('some-new-token');
      jest.spyOn(configService, 'get').mockReturnValue('3600');

      const result = await authService.getNewAccessAndRefreshToken(userId);

      expect(result).toHaveProperty('accessTokenCookie');
      expect(result).toHaveProperty('refreshTokenCookie');
    });
  });

  describe('getCookieWithJwtAccessToken', () => {
    it('should return a valid access token cookie string', async () => {
      const userId = 'some-uuid';
      jest.spyOn(jwtService, 'sign').mockReturnValue('some-access-token');
      jest.spyOn(configService, 'get').mockReturnValue('3600');

      const result = await authService.getCookieWithJwtAccessToken(userId);

      expect(result).toContain('Authentication=some-access-token');
      expect(result).toContain('HttpOnly');
      expect(result).toContain('Path=/');
      expect(result).toContain('Max-Age=3600');
    });
  });

  describe('getCookieWithJwtRefreshToken', () => {
    it('should return a valid refresh token cookie string', async () => {
      const userId = 'some-uuid';
      jest.spyOn(jwtService, 'sign').mockReturnValue('some-refresh-token');
      jest.spyOn(configService, 'get').mockReturnValue('604800');

      const result = await authService.getCookieWithJwtRefreshToken(userId);

      expect(usersService.setCurrentRefreshToken).toHaveBeenCalledWith('some-refresh-token', userId);
      expect(result).toContain('Refresh=some-refresh-token');
      expect(result).toContain('HttpOnly');
      expect(result).toContain('Path=/');
      expect(result).toContain('Max-Age=604800');
    });

    it('should sanitize inline comments or trailing s in expiration config', async () => {
      const userId = 'some-uuid';
      jest.spyOn(jwtService, 'sign').mockReturnValue('some-access-token');
      jest.spyOn(configService, 'get').mockReturnValue('3600 # 1 hour in seconds');

      const result = await authService.getCookieWithJwtAccessToken(userId);

      expect(jwtService.sign).toHaveBeenCalledWith(
        { sub: userId },
        expect.objectContaining({ expiresIn: '3600s' }),
      );
      expect(result).toContain('Max-Age=3600');
    });
  });

  describe('JwtStrategy.extractJwtToken', () => {
    it('should prioritize Authorization Bearer token over stale Authentication cookie', () => {
      const req = {
        headers: { authorization: 'Bearer fresh-header-token' },
        cookies: { Authentication: 'stale-cookie-token' },
      } as any;

      expect(JwtStrategy.extractJwtToken(req)).toBe('fresh-header-token');
    });

    it('should fall back to Authentication cookie when Authorization header is absent', () => {
      const req = {
        headers: {},
        cookies: { Authentication: 'cookie-token' },
      } as any;

      expect(JwtStrategy.extractJwtToken(req)).toBe('cookie-token');
    });
  });
});