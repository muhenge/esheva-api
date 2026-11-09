import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtGuard } from './guards/auth.guard';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Response } from 'express';

describe('AuthController', () => {
  let authController: AuthController;
  let authService: AuthService;

  const mockUser = {
    id: 'some-uuid',
    phoneNumber: '+250788123456',
  };

  let usersService: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: jest.fn(),
            getNewAccessAndRefreshToken: jest.fn(),
          },
        },
        {
          provide: UsersService,
          useValue: {
            setCurrentRefreshToken: jest.fn(),
            findById: jest.fn(),
            registerUserSimple: jest.fn(),
          },
        },
        JwtService,
        ConfigService,
      ],
    })
      .overrideGuard(JwtGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context.switchToHttp().getRequest();
          req.user = { sub: mockUser.id };
          return true;
        },
      })
      .overrideGuard(JwtRefreshGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context.switchToHttp().getRequest();
          req.user = { sub: mockUser.id };
          return true;
        },
      })
      .compile();

    authController = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
    usersService = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(authController).toBeDefined();
  });

  describe('register', () => {
    it('should register user, set cookies, and return access/refresh tokens', async () => {
      const registerDto = {
        accountType: 'INDIVIDUAL' as any,
        firstName: 'Jane',
        lastName: 'Doe',
        phoneNumber: '+250788123456',
        password: 'password123',
      };
      const res = { setHeader: jest.fn() } as unknown as Response;
      jest.spyOn(usersService, 'registerUserSimple').mockResolvedValue({
        message: 'User registered successfully',
        user: mockUser as any,
      });
      jest.spyOn(authService, 'getNewAccessAndRefreshToken').mockResolvedValue({
        accessToken: 'signup-access-token',
        refreshToken: 'signup-refresh-token',
        accessTokenCookie: 'signup-access-cookie',
        refreshTokenCookie: 'signup-refresh-cookie',
      });

      const result = await authController.register(registerDto, res);

      expect(res.setHeader).toHaveBeenCalledWith('Set-Cookie', [
        'signup-access-cookie',
        'signup-refresh-cookie',
      ]);
      expect(result).toEqual({
        message: 'User registered successfully',
        accessToken: 'signup-access-token',
        refreshToken: 'signup-refresh-token',
        user: mockUser,
      });
    });
  });

  describe('signin', () => {
    it('should set cookies and return user on successful login', async () => {
      const loginDto = { phoneNumber: '+250788123456', password: 'password' };
      const res = { setHeader: jest.fn() } as unknown as Response;
      const loginResult = {
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        accessTokenCookie: 'access-cookie',
        refreshTokenCookie: 'refresh-cookie',
        user: mockUser,
      };
      jest.spyOn(authService, 'login').mockResolvedValue(loginResult as any);

      const result = await authController.login(loginDto, res);

      expect(res.setHeader).toHaveBeenCalledWith('Set-Cookie', ['access-cookie', 'refresh-cookie']);
      expect(result).toEqual({
        message: 'Logged in successfully',
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        user: mockUser,
      });
    });
  });

  describe('refresh', () => {
    it('should set new cookies on successful refresh', async () => {
      const req = { user: { sub: mockUser.id } };
      const res = { setHeader: jest.fn() } as unknown as Response;
      const refreshResult = {
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
        accessTokenCookie: 'new-access-cookie',
        refreshTokenCookie: 'new-refresh-cookie',
      };
      jest.spyOn(authService, 'getNewAccessAndRefreshToken').mockResolvedValue(refreshResult as any);

      const result = await authController.refresh(req, res);

      expect(res.setHeader).toHaveBeenCalledWith('Set-Cookie', ['new-access-cookie', 'new-refresh-cookie']);
      expect(result).toEqual({
        message: 'Token refreshed successfully',
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      });
    });
  });

  describe('logout', () => {
    it('should clear cookies and return success message', async () => {
      const req = { user: { sub: mockUser.id } };
      const res = { clearCookie: jest.fn() } as unknown as Response;

      const result = await authController.logout(req, res);

      expect(res.clearCookie).toHaveBeenCalledWith('Authentication');
      expect(res.clearCookie).toHaveBeenCalledWith('Refresh');
      expect(result).toEqual({ message: 'Logout successful' });
    });
  });

  describe('profile', () => {
    it('should return user profile', async () => {
      const req = { user: { sub: mockUser.id } };
      jest.spyOn(usersService, 'findById').mockResolvedValue(mockUser as any);

      const result = await authController.profile(req);

      expect(result).toEqual(mockUser);
    });
  });
});