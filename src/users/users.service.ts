import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
  NotFoundException,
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
import { DeleteAccountDto } from './dto/delete-account.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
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
      if (!registerData.phoneNumber) {
        throw new BadRequestException('Phone number is required for individual accounts.');
      }
    } else if (accountType === AccountType.SHOP) {
      if (!registerData.shopName) {
        throw new BadRequestException('Shop name is required for shop accounts.');
      }
      if (!registerData.shopAddress) {
        throw new BadRequestException('Shop address is required for shop accounts.');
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

    // Check owner phone for shop accounts
    if (accountType === AccountType.SHOP && registerData.ownerPhone) {
      const existingOwnerPhone = await this.userRepository.findOne({
        where: [
          { phoneNumber: registerData.ownerPhone },
          { shopPhone: registerData.ownerPhone },
        ],
      });

      if (existingOwnerPhone) {
        throw new BadRequestException('Owner phone number already registered.');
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
      firstName: registerData.firstName,
      lastName: registerData.lastName,
      email: registerData.email?.toLowerCase(),
      password: registerData.password,
      username: registerData.username,
    };

    // Add fields based on account type
    if (accountType === AccountType.INDIVIDUAL) {
      userToCreate.phoneNumber = registerData.phoneNumber;
      userToCreate.profileImage = registerData.profileImage;
    } else {
      userToCreate.shopName = registerData.shopName;
      userToCreate.shopDescription = registerData.shopDescription;
      userToCreate.shopAddress = registerData.shopAddress;
      userToCreate.shopPhone = registerData.shopPhone;
      userToCreate.shopEmail = registerData.shopEmail?.toLowerCase();
      userToCreate.shopLogo = registerData.shopLogo;
      userToCreate.businessLicense = registerData.businessLicense;
      userToCreate.phoneNumber = registerData.ownerPhone; // Owner's personal phone
    }

    const user = this.userRepository.create(userToCreate);
    const savedUser = await this.userRepository.save(user);

    // Return response
    const baseResponse = {
      id: savedUser.id,
      accountType: savedUser.accountType,
      firstName: savedUser.firstName,
      lastName: savedUser.lastName,
      email: savedUser.email,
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
          phoneNumber: savedUser.phoneNumber,
          profileImage: savedUser.profileImage,
        },
      };
    } else {
      return {
        message: 'Shop account created successfully.',
        user: {
          ...baseResponse,
          shopName: savedUser.shopName,
          shopDescription: savedUser.shopDescription,
          shopAddress: savedUser.shopAddress,
          shopPhone: savedUser.shopPhone,
          shopEmail: savedUser.shopEmail,
          shopLogo: savedUser.shopLogo,
          businessLicense: savedUser.businessLicense,
          ownerPhone: savedUser.phoneNumber, // Owner's personal phone
        },
      };
    }
  };

  findByPhone = async (phoneNumber: string) => {
    try {
      return await this.userRepository.findOne({
        where: { phoneNumber },
        select: ['id', 'password', 'isBlocked', 'isDeleted'],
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

    const user = await this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.posts', 'post')
      .leftJoinAndSelect('post.pictures', 'picture')
      .select([
        'user.id',
        'user.firstName',
        'user.lastName',
        'user.email',
        'user.phoneNumber',
        'user.username',
        'user.profileImage',
        'user.isActive',
        'user.isAdmin',
        'user.isApproved',
        'user.createdAt',
        'user.updatedAt',
        'post.id',
        'post.title',
        'post.description',
        'post.price',
        'post.location',
        'post.status',
        'post.category',
        'post.createdAt',
        'post.updatedAt',
        'picture.id',
        'picture.url',
        //'picture.createdAt',
      ])
      .where('user.id = :id', { id })
      .orderBy('post.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getOne();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const totalPosts = await this.userRepository
      .createQueryBuilder('user')
      .leftJoin('user.posts', 'post')
      .where('user.id = :id', { id })
      .getCount();

    return {
      ...user,
      posts: user.posts || [],
      pagination: {
        total: totalPosts,
        page,
        limit,
        totalPages: Math.ceil(totalPosts / limit),
      },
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
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'password', 'isDeleted'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isDeleted) {
      throw new BadRequestException('Account is already deleted');
    }

    const isPasswordValid = await bcrypt.compare(
      deleteAccountDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Password is incorrect');
    }

    // Soft delete - mark as deleted instead of actually removing
    await this.userRepository.update(userId, {
      isDeleted: true,
      isActive: false,
    });

    return { message: 'Account deleted successfully' };
  }

  async findByEmail(email: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { email: email.toLowerCase() },
    });
  }

  async findByOAuth(provider: string, oauthId: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { oauthProvider: provider, oauthId },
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
