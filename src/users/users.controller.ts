import { Controller, Post, Body, Get, UseGuards, Param } from '@nestjs/common';
import { CreateUserDto } from './dto/createUser.dto';
import { UsersService } from './users.service';
import { JwtGuard } from 'src/auth/guards';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  async register(@Body() data: CreateUserDto) {
    return await this.usersService.registerUser(data);
  }

  @Get('profile/:id')
  @UseGuards(JwtGuard)
  async getProfile(@Param('id') id: string) {
    return await this.usersService.findById({ id });
  }

}
