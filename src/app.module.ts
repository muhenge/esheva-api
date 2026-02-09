import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseConfig } from './config/database.config';
import { configureCloudinary } from './config/cloudinary.config';
import { AuthModule } from './auth/auth.module';
import { PostModule } from './post/post.module';
import { CacheModule } from '@nestjs/cache-manager';
import * as redisStore from 'cache-manager-ioredis';
import { User } from './users/entities/user.entity';
import { PostEntity } from './post/entities/post.entity';
import { Picture } from './post/entities/picture.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', 'src/.env'],
      expandVariables: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => databaseConfig(configService),
      inject: [ConfigService],
    }),
    // CacheModule.register({
    //   store: redisStore,
    //   host: process.env.REDIS_HOST || 'localhost',
    //   port: process.env.REDIS_PORT ? parseInt(process.env.REDIS_PORT, 10) : 6379,
    //   ttl: 60, // 60 seconds default TTL
    // }),
    UsersModule,
    AuthModule,
    PostModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: 'CLOUDINARY_CONFIG',
      useFactory: () => {
        configureCloudinary();
      },
    },
  ],
})
export class AppModule { }
