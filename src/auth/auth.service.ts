import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { LoginDto } from '../users/dto/login.dto';
import { v4 as uuidv4 } from 'uuid';
import { CreateUserDto } from '../users/dto/createUser.dto';
import { ProfileDto } from './dto/profile.dto';
import { User } from '../users/entities/user.entity';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) { }

  async signup(data: CreateUserDto) {
    return await this.usersService.registerUser(data);
  }

  // async validateUser(phone: string, password: string) {
  //   const user = await this.usersService.findByPhone(phone);
  //   if (user && (await bcrypt.compare(password, user.password))) {
  //     return user;
  //   }
  //   throw new UnauthorizedException('Nta mwirondoro wawe wabonetse');
  // }

  async login(loginDto: LoginDto) {
    const user = await this.usersService.validateUser(
      loginDto.phoneNumber,
      loginDto.password,
    );

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const payload = {
      sub: user.id,
      phoneNumber: user.phoneNumber,
      firstName: user.firstName,
    };

    return {
      access_token: this.jwtService.sign(payload),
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
}
