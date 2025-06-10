import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { LoginDto } from 'src/users/dto/login.dto';
import { v4 as uuidv4 } from 'uuid';
import { CreateUserDto } from '../users/dto/createUser.dto';
import { ProfileDto } from './dto/profile.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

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

  async login(data: LoginDto) {
    const user = await this.usersService.validateUser(
      data.phoneNumber,
      data.password,
    );
    const payload = {
      sub: user.id,
      phone: user.phoneNumber,
      firstName: user.firstName,
      jti: uuidv4(),
    };

    const token = this.jwtService.sign(payload);

    return {
      access_token: token,
      user,
    };
  }
}
