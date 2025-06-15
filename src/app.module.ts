import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { getDatabaseConfig } from './config/database.config';
import { AuthModule } from './auth/auth.module';
import { PostModule } from './post/post.module';
import { User } from './users/entities/user.entity';
import { PostEntity } from './post/entities/post.entity';
import { Picture } from './post/entities/picture.entity';
import { configureCloudinary } from './config/cloudinary.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      expandVariables: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        ...getDatabaseConfig(configService),
        entities: [User, PostEntity, Picture],
        autoLoadEntities: true,
        synchronize: configService.get('NODE_ENV') === 'development', // Auto-sync only in dev
      }),
      inject: [ConfigService],
    }),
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
export class AppModule {}
