import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/createUser.dto';
import { PaginationDto } from './dto/pagination.dto';
import * as bcrypt from 'bcryptjs';
import { PostEntity } from '../post/entities/post.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    //private readonly configService: ConfigService,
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

    // Get total count of posts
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
}
