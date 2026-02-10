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
  Patch,
  Query,
} from '@nestjs/common';
// import { PostPaginatedResult, PostCursorPaginatedResult } from './types/post.types';
import { FilesInterceptor } from '@nestjs/platform-express';
import { PostService } from './post.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { UpdatePostDetailsDto } from './dto/update-post-details.dto';
import { JwtGuard } from '../auth/guards';
import { GetUser } from '../auth/decorators';
import { User } from '../users/entities/user.entity';
import { storage, deleteFromCloudinary } from '../config/cloudinary.config';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiCookieAuth,
  ApiSecurity,
  ApiParam,
  ApiQuery,
  ApiConsumes,
} from '@nestjs/swagger';

@ApiTags('posts')
@ApiSecurity('api-key')
@Controller('posts')
export class PostController {
  constructor(private readonly postService: PostService) {}

  @Post()
  @UseGuards(JwtGuard)
  @UseInterceptors(FilesInterceptor('images', 10, { storage }))
  @ApiBearerAuth('JWT-auth')
  @ApiCookieAuth('jwt')
  @ApiOperation({ summary: 'Create a new post/product' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({
    status: 201,
    description: 'Post created successfully',
    schema: {
      example: {
        id: 'uuid',
        title: 'iPhone 13 Pro Max',
        description: 'Brand new iPhone',
        price: 850000,
        location: 'Kigali',
        category: 'Electronics',
        status: 'AVAILABLE',
        createdAt: '2023-01-01T00:00:00.000Z',
        pictures: [{ id: 'uuid', url: 'https://cloudinary.com/image.jpg' }],
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async create(
    @Body() createPostDto: CreatePostDto,
    @GetUser() user: User,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    interface UploadedFile extends Express.Multer.File {
      path: string;
    }

    const pictures = (files || []).map((file: UploadedFile) => ({
      url: file.path, // Cloudinary adds path to the file object
    }));

    //console.log('Processing post with pictures:', pictures);

    //console.log('Pictures array:', pictures);
    return await this.postService.create(
      {
        ...createPostDto,
        pictures,
      },
      user,
    );
  }

  @Get('feed/search')
  @ApiOperation({ summary: 'Search available products' })
  @ApiQuery({ name: 'q', description: 'Search query', example: 'iPhone' })
  @ApiQuery({
    name: 'page',
    description: 'Page number',
    example: 1,
    required: false,
  })
  @ApiQuery({
    name: 'limit',
    description: 'Items per page',
    example: 20,
    required: false,
  })
  @ApiResponse({
    status: 200,
    description: 'Search results retrieved successfully',
    schema: {
      example: {
        data: [],
        pagination: {
          total: 0,
          page: 1,
          limit: 20,
          totalPages: 0,
        },
      },
    },
  })
  async searchFeed(
    @Query('q') q: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ): Promise<any> {
    return await this.postService.searchAvailableProducts(
      q,
      Number(page),
      Number(limit),
    );
  }

  @Patch(':id/status')
  @UseGuards(JwtGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiCookieAuth('jwt')
  @ApiOperation({ summary: 'Update post status (e.g., mark as sold)' })
  @ApiParam({ name: 'id', description: 'Post ID', example: 'uuid-string' })
  @ApiResponse({
    status: 200,
    description: 'Post status updated successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async updateStatus(
    @Param('id') id: string,
    @Body() updatePostDto: UpdatePostDto,
    @GetUser() user: User,
  ) {
    return await this.postService.updateStatus(id, updatePostDto, user);
  }

  @Patch(':id')
  @UseGuards(JwtGuard)
  @UseInterceptors(FilesInterceptor('images', 10, { storage: storage }))
  @ApiBearerAuth('JWT-auth')
  @ApiCookieAuth('jwt')
  @ApiOperation({
    summary:
      'Update post details (title, description, price, location, category, status, images)',
    description: `
      Update post details including title, description, price, location, category, and status.
      Also supports adding new images to the post (does not replace existing images).

      **Note**: Only the post owner can update the post.
      **Supported image formats**: JPEG, PNG, WebP (based on Cloudinary configuration)
      **Maximum images per upload**: 10
    `,
  })
  @ApiConsumes('multipart/form-data')
  @ApiParam({
    name: 'id',
    description: 'Post ID',
    example: 'uuid-string',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Post updated successfully',
    schema: {
      example: {
        id: 'uuid',
        title: 'Updated iPhone 13 Pro Max',
        description: 'Updated description of the product',
        price: 850000,
        location: 'Kigali',
        category: 'Electronics',
        status: 'AVAILABLE',
        views: 0,
        soldOutAt: null,
        createdAt: '2023-01-01T00:00:00.000Z',
        updatedAt: '2023-01-02T00:00:00.000Z',
        author: {
          id: 'uuid',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@example.com',
          phoneNumber: '+250788123456',
          username: 'johndoe',
          profileImage: null,
          isActive: true,
          isAdmin: false,
          isApproved: true,
        },
        pictures: [
          {
            id: 'uuid',
            url: 'https://res.cloudinary.com/demo/image/upload/v123456/iphone_abc123.jpg',
          },
        ],
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Bad Request - Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized - Invalid token' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Not owner of the post',
  })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async updatePost(
    @Param('id') id: string,
    @Body() updatePostDetailsDto: UpdatePostDetailsDto,
    @GetUser() user: User,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    interface UploadedFile extends Express.Multer.File {
      path: string;
    }

    // Process uploaded images if any
    if (files && files.length > 0) {
      const pictures = (files as UploadedFile[]).map((file) => ({
        url: file.path, // Cloudinary adds path to the file object
      }));

      // Merge the uploaded pictures with the DTO
      updatePostDetailsDto = {
        ...updatePostDetailsDto,
        pictures: [...(updatePostDetailsDto.pictures || []), ...pictures],
      };
    }

    return await this.postService.updatePostDetails(
      id,
      updatePostDetailsDto,
      user,
    );
  }

  @Get('feed')
  @ApiOperation({ summary: 'Get available products with pagination' })
  @ApiQuery({
    name: 'page',
    description: 'Page number',
    example: 1,
    required: false,
  })
  @ApiQuery({
    name: 'limit',
    description: 'Items per page',
    example: 20,
    required: false,
  })
  @ApiResponse({
    status: 200,
    description: 'Available products retrieved successfully',
    schema: {
      example: {
        data: [],
        pagination: {
          total: 0,
          page: 1,
          limit: 20,
          totalPages: 0,
        },
      },
    },
  })
  async getAvailableProducts(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ): Promise<any> {
    return await this.postService.findAvailableProductsPaginated(
      Number(page),
      Number(limit),
    );
  }

  @Get('feed/cursor')
  @ApiOperation({
    summary:
      'Get available products with cursor-based pagination (for better performance with large datasets)',
  })
  @ApiQuery({
    name: 'limit',
    description: 'Items per page',
    example: 20,
    required: false,
  })
  @ApiQuery({
    name: 'cursor',
    description: 'Cursor for pagination',
    example: 'uuid-string',
    required: false,
  })
  @ApiResponse({
    status: 200,
    description: 'Available products retrieved successfully',
    schema: {
      example: {
        data: [],
        hasNext: false,
        nextCursor: null,
      },
    },
  })
  async getAvailableProductsWithCursor(
    @Query('limit') limit?: number,
    @Query('cursor') cursor?: string,
  ): Promise<any> {
    return await this.postService.findAvailableProductsCursor(
      limit ? Number(limit) : 20,
      cursor,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all posts (admin only)' })
  @ApiResponse({
    status: 200,
    description: 'All posts retrieved successfully',
  })
  async findAll() {
    return await this.postService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific post by ID' })
  @ApiParam({ name: 'id', description: 'Post ID', example: 'uuid-string' })
  @ApiResponse({
    status: 200,
    description: 'Post retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async findOne(@Param('id') id: string) {
    return await this.postService.findOne(id);
  }

  @Delete(':id')
  @UseGuards(JwtGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiCookieAuth('jwt')
  @ApiOperation({ summary: 'Delete a post' })
  @ApiParam({ name: 'id', description: 'Post ID', example: 'uuid-string' })
  @ApiResponse({
    status: 200,
    description: 'Post deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Post not found' })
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
