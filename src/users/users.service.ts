import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { User, AccountType } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/createUser.dto';
import { RegisterDto } from './dto/register.dto';
import { PaginationDto } from './dto/pagination.dto';
import * as bcrypt from 'bcryptjs';
import { PostEntity } from '../post/entities/post.entity';
import { ChangePasswordDto } from '../auth/dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { Picture } from '../post/entities/picture.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
    @InjectRepository(Picture)
    private readonly pictureRepository: Repository<Picture>,
  ) {}

  registerUser = async (data: CreateUserDto) => {
    const existingPhone = await this.userRepository.findOne({
      where: { phoneNumber: data.phoneNumber },
    });

    if (existingPhone) {
      throw new BadRequestException('Phone number already registered.');
    }

    if (data.email) {
      const existingEmail = await this.userRepository.findOne({
        where: { email: data.email.toLowerCase() },
      });

      if (existingEmail) {
        throw new BadRequestException('Email already registered.');
      }
    }

    const user = this.userRepository.create(data);
    const savedUser = await this.userRepository.save(user);

    return {
      message: 'User registered successfully.',
      user: {
        firstName: savedUser.firstName,
        lastName: savedUser.lastName,
        email: savedUser.email,
        phoneNumber: savedUser.phoneNumber,
        username: savedUser.username,
        profileImage: savedUser.profileImage,
        createdAt: savedUser.createdAt,
        updatedAt: savedUser.updatedAt,
        isActive: savedUser.isActive,
        isAdmin: savedUser.isAdmin,
        isApproved: savedUser.isApproved,
      },
    };
  };

  registerUserSimple = async (registerData: RegisterDto) => {
    const { accountType } = registerData;

    // Validate required fields based on account type
    if (accountType === AccountType.INDIVIDUAL) {
      if (!registerData.firstName) {
        throw new BadRequestException('First name is required for individual accounts.');
      }
      if (!registerData.lastName) {
        throw new BadRequestException('Last name is required for individual accounts.');
      }
      if (!registerData.phoneNumber) {
        throw new BadRequestException('Phone number is required for individual accounts.');
      }
    } else if (accountType === AccountType.SHOP) {
      if (!registerData.shopName) {
        throw new BadRequestException('Shop name is required for shop accounts.');
      }
      if (!registerData.shopPhone) {
        throw new BadRequestException('Shop phone is required for shop accounts.');
      }
    }

    // Check for existing phone numbers
    const phoneToCheck = accountType === AccountType.SHOP ? registerData.shopPhone : registerData.phoneNumber;
    if (phoneToCheck) {
      const existingPhone = await this.userRepository.findOne({
        where: [
          { phoneNumber: phoneToCheck },
          { shopPhone: phoneToCheck },
        ],
      });

      if (existingPhone) {
        throw new BadRequestException('Phone number already registered.');
      }
    }

    // Check for existing emails
    if (registerData.email) {
      const existingEmail = await this.userRepository.findOne({
        where: [
          { email: registerData.email.toLowerCase() },
          { shopEmail: registerData.email.toLowerCase() },
        ],
      });

      if (existingEmail) {
        throw new BadRequestException('Email already registered.');
      }
    }

    if (registerData.shopEmail) {
      const existingShopEmail = await this.userRepository.findOne({
        where: [
          { email: registerData.shopEmail.toLowerCase() },
          { shopEmail: registerData.shopEmail.toLowerCase() },
        ],
      });

      if (existingShopEmail) {
        throw new BadRequestException('Shop email already registered.');
      }
    }

    // Check for existing shop name (for shop accounts)
    if (accountType === AccountType.SHOP && registerData.shopName) {
      const existingShop = await this.userRepository.findOne({
        where: { shopName: registerData.shopName },
      });

      if (existingShop) {
        throw new BadRequestException('Shop name already exists.');
      }
    }

    // Create user object
    const userToCreate: Partial<User> = {
      accountType,
      password: registerData.password,
      username: registerData.username,
    };

    // Add fields based on account type
    if (accountType === AccountType.INDIVIDUAL) {
      userToCreate.firstName = registerData.firstName;
      userToCreate.lastName = registerData.lastName;
      userToCreate.phoneNumber = registerData.phoneNumber;
      userToCreate.email = registerData.email?.toLowerCase();
      userToCreate.profileImage = registerData.profileImage;
    } else {
      // For shop accounts, use shop name as display name
      userToCreate.firstName = registerData.shopName; // Use shop name as first name
      userToCreate.lastName = 'Shop'; // Generic last name for shops
      userToCreate.shopName = registerData.shopName;
      userToCreate.shopAddress = registerData.shopAddress;
      userToCreate.shopPhone = registerData.shopPhone;
      userToCreate.shopEmail = registerData.shopEmail?.toLowerCase();
    }

    const user = this.userRepository.create(userToCreate);
    const savedUser = await this.userRepository.save(user);

    // Return response
    const baseResponse = {
      id: savedUser.id,
      accountType: savedUser.accountType,
      username: savedUser.username,
      createdAt: savedUser.createdAt,
      updatedAt: savedUser.updatedAt,
      isActive: savedUser.isActive,
      isAdmin: savedUser.isAdmin,
      isApproved: savedUser.isApproved,
    };

    if (accountType === AccountType.INDIVIDUAL) {
      return {
        message: 'Individual account created successfully.',
        user: {
          ...baseResponse,
          firstName: savedUser.firstName,
          lastName: savedUser.lastName,
          phoneNumber: savedUser.phoneNumber,
          email: savedUser.email,
          profileImage: savedUser.profileImage,
        },
      };
    } else {
      return {
        message: 'Shop account created successfully.',
        user: {
          ...baseResponse,
          shopName: savedUser.shopName,
          shopAddress: savedUser.shopAddress,
          shopPhone: savedUser.shopPhone,
          shopEmail: savedUser.shopEmail,
        },
      };
    }
  };

  findByPhone = async (phoneNumber: string) => {
    try {
      return await this.userRepository.findOne({
        where: [{ phoneNumber }, { shopPhone: phoneNumber }],
        select: ['id', 'password', 'isBlocked', 'isDeleted', 'accountType'],
      });
    } catch (error: any) {
      throw new BadRequestException(
        error.message || 'Error finding user by phone number',
      );
    }
  };

  async validateUser(phone: string, pass: string): Promise<Partial<User>> {
    const user = await this.findByPhone(phone);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.isBlocked) {
      throw new UnauthorizedException('Account is blocked');
    }

    if (user.isDeleted) {
      throw new UnauthorizedException('Account not found');
    }

    const isPasswordValid = await bcrypt.compare(pass, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException(`Umubare w'ibanga ntabwo ari wo`);
    }

    return await this.findById(user.id);
  }

  async findById(
    id: string,
    paginationDto?: PaginationDto,
  ): Promise<
    Partial<User> & {
      posts: PostEntity[];
      pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    }
  > {
    const { page = 1, limit = 10 } = paginationDto || {};
    const skip = (page - 1) * limit;

    // First, get the user without posts
    const user = await this.userRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.firstName',
        'user.lastName',
        'user.email',
        'user.phoneNumber',
        'user.shopPhone',
        'user.shopName',
        'user.shopAddress',
        'user.shopEmail',
        'user.username',
        'user.profileImage',
        'user.isActive',
        'user.isAdmin',
        'user.isApproved',
        'user.createdAt',
        'user.updatedAt',
      ])
      .where(
        'user.id = :id AND user.isActive = true AND user.isBlocked = false AND user.isDeleted = false',
        { id },
      )
      .getOne();

    if (!user) {
      // Check if user exists but is inactive/blocked/deleted
      const userExists = await this.userRepository.findOne({
        where: { id },
        select: ['id', 'isActive', 'isBlocked', 'isDeleted']
      });

      if (userExists) {
        if (userExists.isDeleted) {
          throw new NotFoundException('Account has been deleted');
        } else if (userExists.isBlocked) {
          throw new NotFoundException('Account is blocked');
        } else if (!userExists.isActive) {
          throw new NotFoundException('Account is not active');
        }
      }

      throw new NotFoundException('User not found');
    }

    // Get posts with pictures in a separate optimized query
    const [posts, totalPosts] = await this.postRepository.findAndCount({
      where: { authorId: id },
      relations: ['pictures'],
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    const postsWithViewCount = (posts || []).map((post) => ({
      ...post,
      viewCount: Number(post.views ?? 0),
      likeCount: Number(post.likes ?? 0),
    }));

    Logger.log('Posts with view count:', postsWithViewCount);

    return {
      ...user,
      posts: postsWithViewCount,
      pagination: {
        total: totalPosts,
        page,
        limit,
        totalPages: Math.ceil(totalPosts / limit),
      },
    };
  }

  async updateProfile(
    userId: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<{ message: string; user: Partial<User> }> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: [
        'id',
        'firstName',
        'lastName',
        'username',
        'email',
        'profileImage',
        'isDeleted',
        'isBlocked',
      ],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isDeleted) {
      throw new BadRequestException('Account has been deleted');
    }

    if (user.isBlocked) {
      throw new BadRequestException('Account is blocked');
    }

    // Check if username is being updated and if it's already taken
    if (updateProfileDto.username && updateProfileDto.username !== user.username) {
      const existingUsername = await this.userRepository.findOne({
        where: { username: updateProfileDto.username },
      });
      if (existingUsername && existingUsername.id !== userId) {
        throw new BadRequestException('Username already taken');
      }
    }

    // Check if email is being updated and if it's already taken
    if (updateProfileDto.email && updateProfileDto.email !== user.email) {
      const existingEmail = await this.userRepository.findOne({
        where: { email: updateProfileDto.email.toLowerCase() },
      });
      if (existingEmail && existingEmail.id !== userId) {
        throw new BadRequestException('Email already registered');
      }
    }

    // Update user fields
    await this.userRepository.update(userId, {
      firstName: updateProfileDto.firstName || user.firstName,
      lastName: updateProfileDto.lastName || user.lastName,
      username: updateProfileDto.username || user.username,
      email: updateProfileDto.email ? updateProfileDto.email.toLowerCase() : user.email,
      profileImage: updateProfileDto.profileImage !== undefined ? updateProfileDto.profileImage : user.profileImage,
    });

    // Reload the updated user
    const updatedUser = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'firstName', 'lastName', 'username', 'email', 'profileImage', 'isActive', 'isAdmin', 'isApproved'],
    });

    if (!updatedUser) {
      throw new NotFoundException('User not found after update');
    }

    return {
      message: 'Profile updated successfully',
      user: updatedUser,
    };
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'password'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedNewPassword = await bcrypt.hash(
      changePasswordDto.newPassword,
      salt,
    );

    await this.userRepository.update(userId, {
      password: hashedNewPassword,
    });

    return { message: 'Password changed successfully' };
  }

  async generateResetCode(phoneNumber: string): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { phoneNumber },
    });

    if (!user) {
      throw new NotFoundException('User with this phone number not found');
    }

    if (user.isBlocked || user.isDeleted) {
      throw new UnauthorizedException('Account is not accessible');
    }

    // Generate 6-digit reset code
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetCodeExpiry = new Date();
    resetCodeExpiry.setMinutes(resetCodeExpiry.getMinutes() + 15); // 15 minutes expiry

    await this.userRepository.update(user.id, {
      resetCode,
      resetCodeExpiry,
    });

    // TODO: Send SMS with reset code
    // For now, we'll just return success message
    console.log(`Reset code for ${phoneNumber}: ${resetCode}`);

    return { message: 'Reset code sent to your phone number' };
  }

  async resetPassword(
    phoneNumber: string,
    resetCode: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { phoneNumber },
      select: ['id', 'resetCode', 'resetCodeExpiry', 'isBlocked', 'isDeleted'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isBlocked || user.isDeleted) {
      throw new UnauthorizedException('Account is not accessible');
    }

    if (!user.resetCode || user.resetCode !== resetCode) {
      throw new UnauthorizedException('Invalid reset code');
    }

    if (!user.resetCodeExpiry || new Date() > user.resetCodeExpiry) {
      throw new UnauthorizedException('Reset code has expired');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await this.userRepository.update(user.id, {
      password: hashedPassword,
      resetCode: undefined,
      resetCodeExpiry: undefined,
    });

    return { message: 'Password reset successfully' };
  }

  async setCurrentRefreshToken(refreshToken: string | null, userId: string) {
    let hashedRefreshToken: string | null = null;
    if (refreshToken) {
      const salt = await bcrypt.genSalt(10);
      hashedRefreshToken = await bcrypt.hash(refreshToken, salt);
    }
    await this.userRepository.update(userId, {
      refreshToken: hashedRefreshToken,
    });
  }

  async getUserIfRefreshTokenMatches(refreshToken: string, userId: string) {
    const user = await this.findById(userId);

    const isRefreshTokenMatching = await bcrypt.compare(
      refreshToken,
      user.refreshToken || '',
    );

    if (isRefreshTokenMatching) {
      return user;
    }
  }

  async deleteAccount(
    userId: string,
    deleteAccountDto: DeleteAccountDto,
    requestIp?: string  // Optional IP for audit logging
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'password', 'isDeleted', 'isBlocked', 'isActive', 'email', 'username'],
    });

    if (!user) {
      // Log failed attempt for security monitoring
      console.log(`Delete account attempt failed: User not found - UserID: ${userId}, IP: ${requestIp}`);
      throw new NotFoundException('User not found');
    }

    if (user.isDeleted) {
      throw new BadRequestException('Account is already deleted');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      deleteAccountDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      // Log failed password attempt
      console.log(`Delete account failed: Invalid password - UserID: ${userId}, IP: ${requestIp}`);
      throw new UnauthorizedException('Password is incorrect');
    }

    // Perform soft delete with additional audit information
    await this.userRepository.update(userId, {
      isDeleted: true,
      isActive: false,
      deletedAt: new Date(), // Track when account was deleted
      deletedReason: 'USER_REQUESTED', // Track reason for deletion
    });

    // Log successful deletion for audit purposes
    console.log(`Account deleted successfully - UserID: ${userId}, Email: ${user.email}, Username: ${user.username}, IP: ${requestIp}`);

    return { message: 'Account deleted successfully' };
  }

  async findUser(options: {
    id?: string,
    email?: string,
    phoneNumber?: string,
    includeDeleted?: boolean
  }): Promise<User | null> {
    const conditions: any = {};

    if (options.id) conditions.id = options.id;
    if (options.email) conditions.email = options.email.toLowerCase();
    if (options.phoneNumber) conditions.phoneNumber = options.phoneNumber;

    // Only exclude deleted accounts unless explicitly requested
    if (!options.includeDeleted) {
      conditions.isActive = true;
      conditions.isBlocked = false;
      conditions.isDeleted = false;
    }

    return await this.userRepository.findOne({
      where: conditions,
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: {
        email: email.toLowerCase(),
        isActive: true,
        isBlocked: false,
        isDeleted: false
      },
    });
  }

  async findByOAuth(provider: string, oauthId: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: {
        oauthProvider: provider,
        oauthId,
        isActive: true,
        isBlocked: false,
        isDeleted: false
      },
    });
  }

  async createOAuthUser(oauthData: any): Promise<User> {
    const user = this.userRepository.create({
      email: oauthData.email,
      firstName: oauthData.firstName,
      lastName: oauthData.lastName,
      profileImage: oauthData.profileImage,
      oauthProvider: oauthData.oauthProvider,
      oauthId: oauthData.oauthId,
      isActive: true,
      isApproved: true, // Auto-approve OAuth users
    });

    return await this.userRepository.save(user);
  }

  async linkOAuthAccount(
    userId: string,
    provider: string,
    oauthId: string,
  ): Promise<User> {
    await this.userRepository.update(userId, {
      oauthProvider: provider,
      oauthId,
    });

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
}
