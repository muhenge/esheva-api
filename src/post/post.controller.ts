import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  Patch,
  Query,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { PostService } from './post.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { JwtGuard } from '../auth/guards';
import { GetUser } from '../auth/decorators';
import { User } from '../users/entities/user.entity';
import { Multer } from 'multer';
import { deleteFromCloudinary, storage } from '../config/cloudinary.config';

interface CloudinaryFile extends Multer.File {
  path: string;
}

@Controller('posts')
export class PostController {
  constructor(private readonly postService: PostService) {}

  @Post()
  @UseGuards(JwtGuard)
  @UseInterceptors(FilesInterceptor('images', 5, { storage })) // Use your Cloudinary storage here
  async create(
    @Body() createPostDto: CreatePostDto,
    @GetUser() user: User,
    @UploadedFiles() files: CloudinaryFile[],
  ) {
    console.log('Uploaded files:', files); // Debug log

    const pictures =
      files?.map((file) => ({
        url: file.path, // This should now contain the Cloudinary URL
      })) || [];

    console.log('Pictures array:', pictures); // Debug log

    return await this.postService.create(
      {
        ...createPostDto,
        pictures,
      },
      user,
    );
  }

  @Get('feed/search')
  async searchFeed(
    @Query('q') q: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return await this.postService.searchAvailableProducts(
      q,
      Number(page),
      Number(limit),
    );
  }

  @Get('feed')
  async getAvailableProducts(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return await this.postService.findAvailableProductsPaginated(
      Number(page),
      Number(limit),
    );
  }

  @Get()
  async findAll() {
    return await this.postService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return await this.postService.findOne(id);
  }

  @Patch(':id/status')
  @UseGuards(JwtGuard)
  async updateStatus(
    @Param('id') id: string,
    @Body() updatePostDto: UpdatePostDto,
    @GetUser() user: User,
  ) {
    return await this.postService.updateStatus(id, updatePostDto, user);
  }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updatePostDto: UpdatePostDto) {
  //   return this.postService.update(+id, updatePostDto);
  // }

  @Delete(':id')
  @UseGuards(JwtGuard)
  async remove(@Param('id') id: string) {
    const post = await this.postService.findOne(id);
    if (post.pictures) {
      for (const picture of post.pictures) {
        if (picture.url) {
          const urlParts = picture.url.split('/');
          const fileName = urlParts[urlParts.length - 1];
          const publicId = fileName.split('.')[0];
          await (deleteFromCloudinary as (publicId: string) => Promise<any>)(
            `esheva-products/${publicId}`,
          );
        }
      }
    }
    return await this.postService.remove(id);
  }
}
