import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { LoginDto } from '../users/dto/login.dto';
import { CreateUserDto } from '../users/dto/createUser.dto';
import { ProfileDto } from './dto/profile.dto';
import { User } from '../users/entities/user.entity';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto';

import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async signup(data: CreateUserDto) {
    return await this.usersService.registerUser(data);
  }

  private resolveExpirationSeconds(configKey: string, fallbackSeconds: number): number {
    const raw = this.configService.get<string | number>(configKey);
    if (raw === undefined || raw === null) {
      return fallbackSeconds;
    }
    const cleaned = String(raw).trim().replace(/s$/i, '');
    const parsed = Number.parseInt(cleaned, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallbackSeconds;
  }

  async getCookieWithJwtAccessToken(userId: string) {
    const payload = { sub: userId };
    const expirationSeconds = this.resolveExpirationSeconds('JWT_EXPIRATION_TIME', 604800);
    const token = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: `${expirationSeconds}s`,
    });
    const isProduction = process.env.NODE_ENV === 'production';
    const secureFlag = isProduction ? '; Secure' : '';
    return `Authentication=${token}; HttpOnly; Path=/; Max-Age=${expirationSeconds}; SameSite=Lax${secureFlag}`;
  }

  async getCookieWithJwtRefreshToken(userId: string) {
    const payload = { sub: userId };
    const expirationSeconds = this.resolveExpirationSeconds('JWT_REFRESH_EXPIRATION_TIME', 604800);
    const token = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
      expiresIn: `${expirationSeconds}s`,
    });
    await this.usersService.setCurrentRefreshToken(token, userId);
    const isProduction = process.env.NODE_ENV === 'production';
    const secureFlag = isProduction ? '; Secure' : '';
    return `Refresh=${token}; HttpOnly; Path=/; Max-Age=${expirationSeconds}; SameSite=Lax${secureFlag}`;
  }

  async getNewAccessAndRefreshToken(userId: string) {
    const payload = { sub: userId };
    const accessExpirationSeconds = this.resolveExpirationSeconds('JWT_EXPIRATION_TIME', 604800);
    const refreshExpirationSeconds = this.resolveExpirationSeconds('JWT_REFRESH_EXPIRATION_TIME', 604800);
    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: `${accessExpirationSeconds}s`,
    });
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
      expiresIn: `${refreshExpirationSeconds}s`,
    });
    await this.usersService.setCurrentRefreshToken(refreshToken, userId);

    const isProduction = process.env.NODE_ENV === 'production';
    const secureFlag = isProduction ? '; Secure' : '';
    const accessTokenCookie = `Authentication=${accessToken}; HttpOnly; Path=/; Max-Age=${accessExpirationSeconds}; SameSite=Lax${secureFlag}`;
    const refreshTokenCookie = `Refresh=${refreshToken}; HttpOnly; Path=/; Max-Age=${refreshExpirationSeconds}; SameSite=Lax${secureFlag}`;

    return {
      accessToken,
      refreshToken,
      accessTokenCookie,
      refreshTokenCookie,
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.usersService.validateUser(
      loginDto.phoneNumber,
      loginDto.password,
    );

    if (!user || !user.id) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.getNewAccessAndRefreshToken(user.id);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessTokenCookie: tokens.accessTokenCookie,
      refreshTokenCookie: tokens.refreshTokenCookie,
      user,
    };
  }

  async changePassword(userId: string, changePasswordDto: ChangePasswordDto) {
    return await this.usersService.changePassword(userId, changePasswordDto);
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    return await this.usersService.generateResetCode(forgotPasswordDto.phoneNumber);
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    return await this.usersService.resetPassword(
      resetPasswordDto.phoneNumber,
      resetPasswordDto.resetCode,
      resetPasswordDto.newPassword,
    );
  }

  async validateOAuthUser(oauthUser: any) {
    const { email, oauthProvider, oauthId, firstName, lastName, profileImage } = oauthUser;
    
    // Check if user exists with this OAuth provider
    let user = await this.usersService.findByOAuth(oauthProvider, oauthId);
    
    if (!user && email) {
      // Check if user exists with this email
      user = await this.usersService.findByEmail(email);
      
      if (user) {
        // Link OAuth account to existing user
        user = await this.usersService.linkOAuthAccount(user.id, oauthProvider, oauthId);
      } else {
        // Create new user
        user = await this.usersService.createOAuthUser({
          email,
          firstName,
          lastName,
          profileImage,
          oauthProvider,
          oauthId,
        });
      }
    }
    
    return user;
  }

  async oauthLogin(user: any) {
    if (!user || !user.id) {
      throw new UnauthorizedException('OAuth authentication failed');
    }

    const tokens = await this.getNewAccessAndRefreshToken(user.id);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessTokenCookie: tokens.accessTokenCookie,
      refreshTokenCookie: tokens.refreshTokenCookie,
      user,
    };
  }
}
