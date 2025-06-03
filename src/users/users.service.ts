import { Injectable } from '@nestjs/common';
//import { PrismaService } from 'src/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class UsersService {
  constructor(
    //private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  registerUser = async () => {};
}
