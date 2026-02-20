import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Param,
  Query,
  Delete,
  Req,
  Patch,
} from '@nestjs/common';
import { CreateUserDto } from './dto/createUser.dto';
import { UsersService } from './users.service';
import { JwtGuard } from '../auth/guards/auth.guard';
import { PaginationDto } from './dto/pagination.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiCookieAuth,
  ApiSecurity,
  ApiParam,
} from '@nestjs/swagger';

@ApiTags('users')
@ApiSecurity('api-key')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  @Post('register')
  @ApiOperation({ summary: 'Register a new user (alternative endpoint)' })
  @ApiResponse({ status: 201, description: 'User registered successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation errors' })
  async register(@Body() data: CreateUserDto) {
    return await this.usersService.registerUser(data);
  }

  @Get('profile/:id')
  @UseGuards(JwtGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiCookieAuth('jwt')
  @ApiOperation({ summary: 'Get user profile with posts' })
  @ApiParam({ name: 'id', description: 'User ID', example: 'uuid-string' })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully',
    schema: {
      example: {
        id: 'uuid',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phoneNumber: '+250788123456',
        username: 'johndoe123',
        profileImage: null,
        isActive: true,
        isAdmin: false,
        isApproved: false,
        createdAt: '2023-01-01T00:00:00.000Z',
        updatedAt: '2023-01-01T00:00:00.000Z',
        posts: [],
        pagination: {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0,
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getProfile(
    @Param('id') id: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return await this.usersService.findById(id, paginationDto);
  }

  @Delete('delete-account')
  @UseGuards(JwtGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiCookieAuth('jwt')
  @ApiOperation({ summary: 'Delete user account (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Account deleted successfully',
    schema: {
      example: {
        message: 'Account deleted successfully',
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized - Invalid token or password' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteAccount(
    @Body() deleteAccountDto: DeleteAccountDto,
    @Req() req: Request,
  ) {
    const userId = req.user?.['sub'];
    return await this.usersService.deleteAccount(userId, deleteAccountDto);
  }

  @Patch('profile')
  @UseGuards(JwtGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiCookieAuth('jwt')
  @ApiOperation({ 
    summary: 'Update user profile', 
    description: `
      Update user profile information including first name, last name, username, email, and profile image.
      
      **Note**: 
      - Phone number cannot be changed for security reasons
      - Username and email must be unique
      - Use the change-password endpoint separately to update password
    `
  })
  @ApiResponse({
    status: 200,
    description: 'Profile updated successfully',
    schema: {
      example: {
        message: 'Profile updated successfully',
        user: {
          id: 'uuid',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john.updated@example.com',
          username: 'johndoe_updated',
          profileImage: 'https://example.com/profile.jpg',
          isActive: true,
          isAdmin: false,
          isApproved: true,
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Bad Request - Validation error or username/email already taken' })
  @ApiResponse({ status: 401, description: 'Unauthorized - Invalid token' })
  @ApiResponse({ status: 403, description: 'Forbidden - Account is blocked or deleted' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateProfile(
    @Body() updateProfileDto: UpdateProfileDto,
    @Req() req: Request,
  ) {
    const userId = req.user?.['sub'];
    return await this.usersService.updateProfile(userId, updateProfileDto);
  }
}
