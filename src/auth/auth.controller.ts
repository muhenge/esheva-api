import {
  Controller,
  Post,
  Body,
  Res,
  Get,
  UseGuards,
  Delete,
  Put,
  Req,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from '../users/dto/login.dto';
import type { Request, Response } from 'express';
import { CreateUserDto } from '../users/dto/createUser.dto';
import { RegisterDto } from '../users/dto/register.dto';
import { UsersService } from '../users/users.service';
import { JwtGuard } from './guards/auth.guard';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiCookieAuth,
  ApiSecurity,
} from '@nestjs/swagger';

import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { GoogleOAuthGuard } from './guards/google-oauth.guard';
import { MicrosoftOAuthGuard } from './guards/microsoft-oauth.guard';
import { AppleOAuthGuard } from './guards/apple-oauth.guard';

@ApiTags('auth')
@ApiSecurity('api-key')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Post('signup')
  @ApiOperation({
    summary: 'Register a new user (Individual or Shop)',
    description: `
## Register New Account

Create either an **Individual** or **Shop** account with minimal required information.

### Individual Account
Perfect for personal sellers and casual marketplace users.

**Required Fields:**
- \`firstName\` - Person's first name
- \`lastName\` - Person's last name
- \`phoneNumber\` - Personal phone number
- \`password\` - Account password (min 6 characters)

**Optional Fields:**
- \`email\` - Personal email address
- \`username\` - Custom username (auto-generated if not provided)
- \`profileImage\` - Profile picture URL

### Shop Account (Simplified!)
Perfect for businesses, shops, and boutiques. Only 3 required fields!

**Required Fields:**
- \`shopName\` - Name of your business/shop
- \`shopPhone\` - Business phone number
- \`password\` - Account password (min 6 characters)

**Optional Fields:**
- \`shopAddress\` - Physical shop address
- \`shopEmail\` - Business email address
- \`username\` - Custom username (auto-generated if not provided)

### Example Requests

**Individual (Minimum):**
\`\`\`json
{
  "accountType": "INDIVIDUAL",
  "firstName": "John",
  "lastName": "Doe",
  "phoneNumber": "+250788123456",
  "password": "password123"
}
\`\`\`

**Shop (Minimum):**
\`\`\`json
{
  "accountType": "SHOP",
  "shopName": "My Fashion Store",
  "shopPhone": "+250788123456",
  "password": "password123"
}
\`\`\`

**Shop (Complete):**
\`\`\`json
{
  "accountType": "SHOP",
  "shopName": "Fashion Boutique Rwanda",
  "shopPhone": "+250788123456",
  "password": "password123",
  "shopAddress": "KN 4 Ave, Kigali, Rwanda",
  "shopEmail": "contact@fashionboutique.rw",
  "username": "fashionboutique_rw"
}
\`\`\`
    `,
  })
  @ApiResponse({
    status: 201,
    description: 'Account created successfully',
    schema: {
      oneOf: [
        {
          title: 'Individual Account Created',
          type: 'object',
          properties: {
            message: {
              type: 'string',
              example: 'Individual account created successfully.',
            },
            user: {
              type: 'object',
              properties: {
                id: { type: 'string', example: 'uuid-string' },
                accountType: { type: 'string', example: 'INDIVIDUAL' },
                firstName: { type: 'string', example: 'John' },
                lastName: { type: 'string', example: 'Doe' },
                phoneNumber: { type: 'string', example: '+250788123456' },
                email: { type: 'string', example: 'john@example.com' },
                username: { type: 'string', example: 'johndoe123' },
                profileImage: { type: 'string', nullable: true, example: null },
                createdAt: { type: 'string', example: '2023-01-01T00:00:00.000Z' },
                updatedAt: { type: 'string', example: '2023-01-01T00:00:00.000Z' },
                isActive: { type: 'boolean', example: true },
                isAdmin: { type: 'boolean', example: false },
                isApproved: { type: 'boolean', example: false },
              },
            },
          },
        },
        {
          title: 'Shop Account Created',
          type: 'object',
          properties: {
            message: {
              type: 'string',
              example: 'Shop account created successfully.',
            },
            user: {
              type: 'object',
              properties: {
                id: { type: 'string', example: 'uuid-string' },
                accountType: { type: 'string', example: 'SHOP' },
                username: { type: 'string', example: 'fashionboutique_rw' },
                shopName: { type: 'string', example: 'Fashion Boutique Rwanda' },
                shopPhone: { type: 'string', example: '+250788123456' },
                shopAddress: { type: 'string', nullable: true, example: 'KN 4 Ave, Kigali, Rwanda' },
                shopEmail: { type: 'string', nullable: true, example: 'contact@fashionboutique.rw' },
                createdAt: { type: 'string', example: '2023-01-01T00:00:00.000Z' },
                updatedAt: { type: 'string', example: '2023-01-01T00:00:00.000Z' },
                isActive: { type: 'boolean', example: true },
                isAdmin: { type: 'boolean', example: false },
                isApproved: { type: 'boolean', example: false },
              },
            },
          },
        },
      ],
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Registration failed - validation errors or duplicate data',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          oneOf: [
            { example: 'Phone number already registered.' },
            { example: 'Email already registered.' },
            { example: 'Shop name already exists.' },
            { example: 'First name is required for individual accounts.' },
            { example: 'Shop name is required for shop accounts.' },
            { example: 'Shop phone is required for shop accounts.' },
          ],
        },
        error: { type: 'string', example: 'Bad Request' },
        statusCode: { type: 'number', example: 400 },
      },
    },
  })
  async register(
    @Body() registerData: RegisterDto,
    @Res({ passthrough: true }) res?: Response,
  ) {
    const result = await this.usersService.registerUserSimple(registerData);
    if (result?.user?.id) {
      const tokens = await this.authService.getNewAccessAndRefreshToken(result.user.id);
      if (res?.setHeader && tokens?.accessTokenCookie && tokens?.refreshTokenCookie) {
        res.setHeader('Set-Cookie', [tokens.accessTokenCookie, tokens.refreshTokenCookie]);
      }
      return {
        ...result,
        ...(tokens?.accessToken ? { accessToken: tokens.accessToken } : {}),
        ...(tokens?.refreshToken ? { refreshToken: tokens.refreshToken } : {}),
      };
    }
    return result;
  }

  @Post('signup/legacy')
  @ApiOperation({
    summary: 'Legacy user registration (deprecated)',
    description: 'Legacy endpoint for backward compatibility. Use /signup instead.',
    deprecated: true,
  })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation errors' })
  async registerLegacy(@Body() data: CreateUserDto) {
    return await this.usersService.registerUser(data);
  }

  @Post('signin')
  @ApiOperation({
    summary: 'Login user',
    description: `
## User Login

Login with the phone number and password used during registration.

### For Individual Accounts:
Use the personal phone number provided during registration.

### For Shop Accounts:
Use the shop/business phone number provided during registration.

### Example Requests:

**Individual Login:**
\`\`\`json
{
  "phoneNumber": "+250788123456",
  "password": "password123"
}
\`\`\`

**Shop Login:**
\`\`\`json
{
  "phoneNumber": "+250788654321",
  "password": "shoppassword123"
}
\`\`\`

After successful login, JWT tokens are automatically set in HTTP-only cookies.
    `
  })
  @ApiResponse({
    status: 200,
    description: 'User logged in successfully',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Logged in successfully',
        },
        user: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'uuid-string' },
            accountType: { type: 'string', example: 'INDIVIDUAL' },
            firstName: { type: 'string', example: 'John' },
            lastName: { type: 'string', example: 'Doe' },
            email: { type: 'string', example: 'john.doe@example.com' },
            phoneNumber: { type: 'string', example: '+250788123456' },
            username: { type: 'string', example: 'johndoe123' },
            shopName: { type: 'string', nullable: true, example: null },
            shopPhone: { type: 'string', nullable: true, example: null },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials - wrong phone number or password',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Invalid credentials' },
        error: { type: 'string', example: 'Unauthorized' },
        statusCode: { type: 'number', example: 401 },
      },
    },
  })
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken, accessTokenCookie, refreshTokenCookie, user } =
      await this.authService.login(loginDto);

    res.setHeader('Set-Cookie', [accessTokenCookie, refreshTokenCookie]);

    return {
      message: 'Logged in successfully',
      ...(accessToken ? { accessToken } : {}),
      ...(refreshToken ? { refreshToken } : {}),
      user,
    };
  }

  @UseGuards(JwtRefreshGuard)
  @Get('refresh')
  @ApiOperation({ summary: 'Refresh token' })
  @ApiResponse({
    status: 200,
    description: 'Token refreshed successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async refresh(@Req() req, @Res({ passthrough: true }) res: Response) {
    const userId = req.user?.sub || req.user?.id;
    const { accessToken, refreshToken, accessTokenCookie, refreshTokenCookie } =
      await this.authService.getNewAccessAndRefreshToken(userId);

    res.setHeader('Set-Cookie', [accessTokenCookie, refreshTokenCookie]);

    return {
      message: 'Token refreshed successfully',
      ...(accessToken ? { accessToken } : {}),
      ...(refreshToken ? { refreshToken } : {}),
    };
  }

  @UseGuards(JwtGuard)
  @Delete('logout')
  @ApiOperation({ summary: 'Logout user' })
  @ApiResponse({
    status: 200,
    description: 'User logged out successfully',
    schema: {
      example: {
        message: 'Logout successful',
      },
    },
  })
  async logout(@Req() req, @Res({ passthrough: true }) res: Response) {
    const userId = req.user?.sub || req.user?.id;
    await this.usersService.setCurrentRefreshToken(null, userId);
    res.clearCookie('Authentication');
    res.clearCookie('Refresh');
    return { message: 'Logout successful' };
  }

  @UseGuards(JwtGuard)
  @Get('profile')
  @ApiOperation({ summary: 'Get user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async profile(@Req() req) {
    const userId = req.user?.sub || req.user?.id;
    return await this.usersService.findById(userId);
  }

  @Put('change-password')
  @UseGuards(JwtGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiCookieAuth('jwt')
  @ApiOperation({ summary: 'Change user password' })
  @ApiResponse({
    status: 200,
    description: 'Password changed successfully',
    schema: {
      example: {
        message: 'Password changed successfully',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid token or current password',
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async changePassword(
    @Body() changePasswordDto: ChangePasswordDto,
    @Req() req: Request,
  ) {
    const userId = req.user?.['sub'];
    return await this.authService.changePassword(userId, changePasswordDto);
  }

  @Post('forgot-password')
  @ApiOperation({ summary: 'Request password reset code' })
  @ApiResponse({
    status: 200,
    description: 'Reset code sent successfully',
    schema: {
      example: {
        message: 'Reset code sent to your phone number',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return await this.authService.forgotPassword(forgotPasswordDto);
  }

  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password using reset code' })
  @ApiResponse({
    status: 200,
    description: 'Password reset successfully',
    schema: {
      example: {
        message: 'Password reset successfully',
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Invalid or expired reset code' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return await this.authService.resetPassword(resetPasswordDto);
  }

  // Google OAuth
  @Get('google')
  @ApiOperation({
    summary: 'Initiate Google OAuth login',
    description: `Redirects to Google OAuth consent screen for authentication. Requires Google OAuth to be configured.`,
  })
  @ApiResponse({
    status: 302,
    description: 'Redirects to Google OAuth consent screen',
  })
  @ApiResponse({
    status: 503,
    description: 'Google OAuth not configured',
  })
  async googleAuth(@Res() res: Response) {
    // Check if Google OAuth is configured
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.status(503).json({
        message: 'Google OAuth is not configured on this server',
        error: 'Service Unavailable',
        statusCode: 503,
      });
    }
    // This will be handled by GoogleOAuthGuard if configured
  }

  @Get('google/callback')
  @ApiOperation({
    summary: 'Google OAuth callback',
    description: `Handles Google OAuth callback and creates/links user account.`,
  })
  @ApiResponse({
    status: 302,
    description: 'Successfully authenticated - redirects to frontend',
  })
  async googleAuthCallback(
    @Req() req,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.status(503).json({
        message: 'Google OAuth is not configured on this server',
        error: 'Service Unavailable',
        statusCode: 503,
      });
    }

    const user = await this.authService.validateOAuthUser(req.user);
    const { accessTokenCookie, refreshTokenCookie } =
      await this.authService.oauthLogin(user);

    res.setHeader('Set-Cookie', [accessTokenCookie, refreshTokenCookie]);
    return res.redirect(`${process.env.FRONTEND_URL}/auth/success`);
  }

  // Microsoft OAuth
  @Get('microsoft')
  @ApiOperation({
    summary: 'Initiate Microsoft OAuth login',
    description: `Redirects to Microsoft OAuth consent screen for authentication. Requires Microsoft OAuth to be configured.`,
  })
  @ApiResponse({
    status: 302,
    description: 'Redirects to Microsoft OAuth consent screen',
  })
  @ApiResponse({
    status: 503,
    description: 'Microsoft OAuth not configured',
  })
  async microsoftAuth(@Res() res: Response) {
    // Check if Microsoft OAuth is configured
    if (!process.env.MICROSOFT_CLIENT_ID || !process.env.MICROSOFT_CLIENT_SECRET) {
      return res.status(503).json({
        message: 'Microsoft OAuth is not configured on this server',
        error: 'Service Unavailable',
        statusCode: 503,
      });
    }
    // This will be handled by MicrosoftOAuthGuard if configured
  }

  @Get('microsoft/callback')
  @ApiOperation({
    summary: 'Microsoft OAuth callback',
    description: `Handles Microsoft OAuth callback and creates/links user account.`,
  })
  @ApiResponse({
    status: 302,
    description: 'Successfully authenticated - redirects to frontend',
  })
  async microsoftAuthCallback(
    @Req() req,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!process.env.MICROSOFT_CLIENT_ID || !process.env.MICROSOFT_CLIENT_SECRET) {
      return res.status(503).json({
        message: 'Microsoft OAuth is not configured on this server',
        error: 'Service Unavailable',
        statusCode: 503,
      });
    }

    const user = await this.authService.validateOAuthUser(req.user);
    const { accessTokenCookie, refreshTokenCookie } =
      await this.authService.oauthLogin(user);

    res.setHeader('Set-Cookie', [accessTokenCookie, refreshTokenCookie]);
    return res.redirect(`${process.env.FRONTEND_URL}/auth/success`);
  }

  // Apple OAuth
  @Get('apple')
  @ApiOperation({
    summary: 'Initiate Apple OAuth login',
    description: `Redirects to Apple OAuth consent screen for authentication. Requires Apple OAuth to be configured.`,
  })
  @ApiResponse({
    status: 302,
    description: 'Redirects to Apple OAuth consent screen',
  })
  @ApiResponse({
    status: 503,
    description: 'Apple OAuth not configured',
  })
  async appleAuth(@Res() res: Response) {
    // Check if Apple OAuth is configured
    if (!process.env.APPLE_CLIENT_ID || !process.env.APPLE_TEAM_ID || !process.env.APPLE_KEY_ID) {
      return res.status(503).json({
        message: 'Apple OAuth is not configured on this server',
        error: 'Service Unavailable',
        statusCode: 503,
      });
    }
    // This will be handled by AppleOAuthGuard if configured
  }

  @Get('apple/callback')
  @ApiOperation({
    summary: 'Apple OAuth callback',
    description: `Handles Apple OAuth callback and creates/links user account.`,
  })
  @ApiResponse({
    status: 302,
    description: 'Successfully authenticated - redirects to frontend',
  })
  async appleAuthCallback(
    @Req() req,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!process.env.APPLE_CLIENT_ID || !process.env.APPLE_TEAM_ID || !process.env.APPLE_KEY_ID) {
      return res.status(503).json({
        message: 'Apple OAuth is not configured on this server',
        error: 'Service Unavailable',
        statusCode: 503,
      });
    }

    const user = await this.authService.validateOAuthUser(req.user);
    const { accessTokenCookie, refreshTokenCookie } =
      await this.authService.oauthLogin(user);

    res.setHeader('Set-Cookie', [accessTokenCookie, refreshTokenCookie]);
    return res.redirect(`${process.env.FRONTEND_URL}/auth/success`);
  }
}