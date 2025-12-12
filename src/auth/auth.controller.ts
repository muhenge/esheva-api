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
import { Response } from 'express';
import { CreateUserDto } from '../users/dto/createUser.dto';
import { RegisterDto } from '../users/dto/register.dto';
import { UsersService } from '../users/users.service';
import { JwtGuard } from './guards/auth.guard';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto';
import { Request } from 'express';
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
      Register a new user account with a simple flat structure. Supports two account types:
      
      **Individual Account (accountType: "INDIVIDUAL"):**
      - Required: firstName, lastName, phoneNumber, password
      - Optional: email, username, profileImage
      
      **Shop Account (accountType: "SHOP"):**
      - Required: firstName, lastName, shopName, shopAddress, shopPhone, password
      - Optional: email, username, shopDescription, shopEmail, shopLogo, businessLicense, ownerPhone
      
      **Example Individual Request:**
      \`\`\`json
      {
        "accountType": "INDIVIDUAL",
        "firstName": "John",
        "lastName": "Doe",
        "phoneNumber": "+250788123456",
        "password": "password123",
        "email": "john@example.com"
      }
      \`\`\`
      
      **Example Shop Request:**
      \`\`\`json
      {
        "accountType": "SHOP",
        "firstName": "Marie",
        "lastName": "Uwimana",
        "shopName": "Fashion Boutique",
        "shopAddress": "Kigali, Rwanda",
        "shopPhone": "+250788123456",
        "password": "password123",
        "shopEmail": "contact@boutique.rw",
        "ownerPhone": "+250788654321"
      }
      \`\`\`
    `
  })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully',
    schema: {
      oneOf: [
        {
          title: 'Individual Account Response',
          example: {
            message: 'Individual account created successfully.',
            user: {
              id: 'uuid',
              accountType: 'INDIVIDUAL',
              firstName: 'John',
              lastName: 'Doe',
              email: 'john.doe@example.com',
              phoneNumber: '+250788123456',
              username: 'johndoe123',
              profileImage: null,
              createdAt: '2023-01-01T00:00:00.000Z',
              updatedAt: '2023-01-01T00:00:00.000Z',
              isActive: true,
              isAdmin: false,
              isApproved: false,
            },
          },
        },
        {
          title: 'Shop Account Response',
          example: {
            message: 'Shop account created successfully.',
            user: {
              id: 'uuid',
              accountType: 'SHOP',
              firstName: 'Marie',
              lastName: 'Uwimana',
              email: 'owner@fashionboutique.rw',
              username: 'fashionboutique_rw',
              shopName: 'Fashion Boutique Rwanda',
              shopDescription: 'Latest fashion trends and accessories',
              shopAddress: 'KN 4 Ave, Kigali, Rwanda',
              shopPhone: '+250788123456',
              shopEmail: 'contact@fashionboutique.rw',
              shopLogo: null,
              businessLicense: 'BL-2023-001234',
              ownerPhone: '+250788654321',
              createdAt: '2023-01-01T00:00:00.000Z',
              updatedAt: '2023-01-01T00:00:00.000Z',
              isActive: true,
              isAdmin: false,
              isApproved: false,
            },
          },
        },
      ],
    },
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Bad request - validation errors, phone/email already exists, or shop name taken',
    schema: {
      example: {
        message: 'Phone number already registered.',
        error: 'Bad Request',
        statusCode: 400,
      },
    },
  })
  async register(@Body() registerData: RegisterDto) {
    return await this.usersService.registerUserSimple(registerData);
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
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({
    status: 200,
    description: 'User logged in successfully',
    schema: {
      example: {
        message: 'Logged in successfully',
        user: {
          id: 'uuid',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john.doe@example.com',
          phoneNumber: '+250788123456',
          username: 'johndoe123',
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessTokenCookie, refreshTokenCookie, user } = await this.authService.login(loginDto);

    res.setHeader('Set-Cookie', [accessTokenCookie, refreshTokenCookie]);

    return {
      message: 'Logged in successfully',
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
    const { accessTokenCookie, refreshTokenCookie } = await this.authService.getNewAccessAndRefreshToken(req.user.sub);

    res.setHeader('Set-Cookie', [accessTokenCookie, refreshTokenCookie]);

    return {
      message: 'Token refreshed successfully',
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
    await this.usersService.setCurrentRefreshToken(null, req.user.sub);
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
    return await this.usersService.findById(req.user.sub);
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
  @ApiResponse({ status: 401, description: 'Unauthorized - Invalid token or current password' })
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
  @UseGuards(GoogleOAuthGuard)
  @ApiOperation({
    summary: 'Initiate Google OAuth login',
    description: `
      Redirects the user to Google's OAuth consent screen.
      
      **Flow:**
      1. User clicks "Sign in with Google" button in frontend
      2. Frontend redirects to this endpoint
      3. User authenticates with Google
      4. Google redirects to callback URL with authorization code
      5. Backend exchanges code for user info and creates/updates user
      6. Sets JWT tokens in cookies and redirects to frontend
      
      **Note:** This endpoint cannot be tested directly in Swagger. Use it from your frontend application.
    `,
  })
  @ApiResponse({
    status: 302,
    description: 'Redirects to Google OAuth consent screen',
  })
  @ApiResponse({
    status: 500,
    description: 'OAuth configuration error',
  })
  async googleAuth() {
    // Guard redirects to Google
  }

  @Get('google/callback')
  @UseGuards(GoogleOAuthGuard)
  @ApiOperation({
    summary: 'Google OAuth callback',
    description: `
      Callback endpoint for Google OAuth. Google redirects here after user authentication.
      
      **Automatic actions:**
      - Creates new user if email doesn't exist
      - Links Google account to existing user if email matches
      - Returns existing user if Google account already linked
      - Sets JWT access and refresh tokens in HTTP-only cookies
      - Redirects to frontend success page
      
      **User data received from Google:**
      - Email
      - First name
      - Last name
      - Profile picture
      - Google ID
    `,
  })
  @ApiResponse({
    status: 302,
    description: 'Successfully authenticated - redirects to frontend with cookies set',
    headers: {
      'Set-Cookie': {
        description: 'JWT access and refresh tokens',
        schema: {
          type: 'string',
          example: 'Authentication=eyJhbGc...; HttpOnly; Path=/; Max-Age=3600',
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'OAuth authentication failed',
  })
  async googleAuthCallback(@Req() req, @Res({ passthrough: true }) res: Response) {
    const user = await this.authService.validateOAuthUser(req.user);
    const { accessTokenCookie, refreshTokenCookie } = await this.authService.oauthLogin(user);

    res.setHeader('Set-Cookie', [accessTokenCookie, refreshTokenCookie]);

    // Redirect to frontend with success
    return res.redirect(`${process.env.FRONTEND_URL}/auth/success`);
  }

  // Microsoft OAuth
  @Get('microsoft')
  @UseGuards(MicrosoftOAuthGuard)
  @ApiOperation({
    summary: 'Initiate Microsoft OAuth login',
    description: `
      Redirects the user to Microsoft's OAuth consent screen.
      
      **Flow:**
      1. User clicks "Sign in with Microsoft" button in frontend
      2. Frontend redirects to this endpoint
      3. User authenticates with Microsoft (Azure AD)
      4. Microsoft redirects to callback URL with authorization code
      5. Backend exchanges code for user info and creates/updates user
      6. Sets JWT tokens in cookies and redirects to frontend
      
      **Supports:**
      - Personal Microsoft accounts (Outlook, Hotmail, Live)
      - Work or school accounts (Azure AD)
      
      **Note:** This endpoint cannot be tested directly in Swagger. Use it from your frontend application.
    `,
  })
  @ApiResponse({
    status: 302,
    description: 'Redirects to Microsoft OAuth consent screen',
  })
  @ApiResponse({
    status: 500,
    description: 'OAuth configuration error',
  })
  async microsoftAuth() {
    // Guard redirects to Microsoft
  }

  @Get('microsoft/callback')
  @UseGuards(MicrosoftOAuthGuard)
  @ApiOperation({
    summary: 'Microsoft OAuth callback',
    description: `
      Callback endpoint for Microsoft OAuth. Microsoft redirects here after user authentication.
      
      **Automatic actions:**
      - Creates new user if email doesn't exist
      - Links Microsoft account to existing user if email matches
      - Returns existing user if Microsoft account already linked
      - Sets JWT access and refresh tokens in HTTP-only cookies
      - Redirects to frontend success page
      
      **User data received from Microsoft:**
      - Email
      - First name
      - Last name
      - Microsoft ID
    `,
  })
  @ApiResponse({
    status: 302,
    description: 'Successfully authenticated - redirects to frontend with cookies set',
    headers: {
      'Set-Cookie': {
        description: 'JWT access and refresh tokens',
        schema: {
          type: 'string',
          example: 'Authentication=eyJhbGc...; HttpOnly; Path=/; Max-Age=3600',
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'OAuth authentication failed',
  })
  async microsoftAuthCallback(@Req() req, @Res({ passthrough: true }) res: Response) {
    const user = await this.authService.validateOAuthUser(req.user);
    const { accessTokenCookie, refreshTokenCookie } = await this.authService.oauthLogin(user);

    res.setHeader('Set-Cookie', [accessTokenCookie, refreshTokenCookie]);

    // Redirect to frontend with success
    return res.redirect(`${process.env.FRONTEND_URL}/auth/success`);
  }

  // Apple OAuth
  @Get('apple')
  @UseGuards(AppleOAuthGuard)
  @ApiOperation({
    summary: 'Initiate Apple OAuth login',
    description: `
      Redirects the user to Apple's OAuth consent screen (Sign in with Apple).
      
      **Flow:**
      1. User clicks "Sign in with Apple" button in frontend
      2. Frontend redirects to this endpoint
      3. User authenticates with Apple ID
      4. Apple redirects to callback URL with authorization code
      5. Backend exchanges code for user info and creates/updates user
      6. Sets JWT tokens in cookies and redirects to frontend
      
      **Privacy Features:**
      - Users can choose to hide their email (Apple provides a relay email)
      - Users can choose to share or hide their name
      
      **Requirements:**
      - Apple Developer account
      - Configured Service ID
      - Private key (.p8 file)
      
      **Note:** This endpoint cannot be tested directly in Swagger. Use it from your frontend application.
    `,
  })
  @ApiResponse({
    status: 302,
    description: 'Redirects to Apple OAuth consent screen',
  })
  @ApiResponse({
    status: 500,
    description: 'OAuth configuration error - check private key and credentials',
  })
  async appleAuth() {
    // Guard redirects to Apple
  }

  @Get('apple/callback')
  @UseGuards(AppleOAuthGuard)
  @ApiOperation({
    summary: 'Apple OAuth callback',
    description: `
      Callback endpoint for Apple OAuth. Apple redirects here after user authentication.
      
      **Automatic actions:**
      - Creates new user if email doesn't exist
      - Links Apple account to existing user if email matches
      - Returns existing user if Apple account already linked
      - Sets JWT access and refresh tokens in HTTP-only cookies
      - Redirects to frontend success page
      
      **User data received from Apple:**
      - Email (may be relay email if user chose to hide)
      - First name (if user chose to share)
      - Last name (if user chose to share)
      - Apple ID (sub)
      
      **Note:** Name is only provided on first sign-in. Store it properly.
    `,
  })
  @ApiResponse({
    status: 302,
    description: 'Successfully authenticated - redirects to frontend with cookies set',
    headers: {
      'Set-Cookie': {
        description: 'JWT access and refresh tokens',
        schema: {
          type: 'string',
          example: 'Authentication=eyJhbGc...; HttpOnly; Path=/; Max-Age=3600',
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'OAuth authentication failed',
  })
  async appleAuthCallback(@Req() req, @Res({ passthrough: true }) res: Response) {
    const user = await this.authService.validateOAuthUser(req.user);
    const { accessTokenCookie, refreshTokenCookie } = await this.authService.oauthLogin(user);

    res.setHeader('Set-Cookie', [accessTokenCookie, refreshTokenCookie]);

    // Redirect to frontend with success
    return res.redirect(`${process.env.FRONTEND_URL}/auth/success`);
  }
}