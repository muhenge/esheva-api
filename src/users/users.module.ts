import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { PostEntity } from '../post/entities/post.entity';
import { Picture } from '../post/entities/picture.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, PostEntity, Picture])],
  providers: [UsersService, ConfigService],
  controllers: [UsersController],
})
export class UsersModule {}
