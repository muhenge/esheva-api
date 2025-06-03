import { BadRequestException, Injectable } from '@nestjs/common';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/createUser.dto';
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
}
