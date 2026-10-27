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
  Res,
  Logger,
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
import { upload, storage, getImageUrl, configureCloudinary } from '../config/storage.config';
import { SearchProductsDto } from './dto/search-products.dto';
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
  private readonly logger = new Logger(PostController.name);
  constructor(private readonly postService: PostService) {}

  @Get('test-cloudinary')
  @ApiOperation({ summary: 'Test Cloudinary connection' })
  async testCloudinary(@Res() res: any) {
    const cloudinary = require('cloudinary').v2;
    try {
      const result = await cloudinary.uploader.upload(
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        { folder: 'esheva-products-test' },
      );
      return res.json({
        success: true,
        message: 'Cloudinary connection successful',
        url: result.secure_url,
      });
    } catch (error: any) {
      console.error('[Cloudinary Test] Error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Cloudinary connection failed',
        error: error.message,
      });
    }
  }

  @Post()
  @UseGuards(JwtGuard)
  @UseInterceptors(
    FilesInterceptor('images', 10, {
      storage: storage,
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB per file
      },
    }),
  )
  @ApiBearerAuth('JWT-auth')
  @ApiCookieAuth('jwt')
  @ApiOperation({
    summary: 'Create a new fashion product listing',
    description: `
      Create a new fashion product with minimal required fields:
      - **title**: Product name (required)
      - **price**: Product price (required)

      Optional fashion-specific fields:
      - **description**: Detailed product info
      - **location**: Where the product is available
      - **category**: Clothing, Shoes, Accessories, etc.
      - **brand**: Brand name
      - **condition**: New, Like New, Good, Fair
      - **size**: S, M, L, XL, etc.
      - **numericSize**: Numeric sizes (e.g., "38", "42")
      - **color**: Product color
      - **fabric**: Material information
      - **styleTags**: Style tags (casual, formal, vintage, etc.)
      - **pictures**: Product images (2-10 photos recommended)
    `,
  })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({
    status: 201,
    description: 'Product created successfully',
    schema: {
      example: {
        id: 'uuid',
        title: 'Summer Floral Dress',
        description: 'Beautiful summer dress with floral pattern, made of 100% cotton',
        price: 45000,
        location: 'Kigali',
        category: 'Clothing',
        brand: 'Zara',
        size: 'M',
        condition: 'NEW',
        color: 'BLUE',
        fabric: '100% Cotton',
        styleTags: ['casual', 'summer', 'floral'],
        status: 'AVAILABLE',
        createdAt: '2023-01-01T00:00:00.000Z',
        pictures: [
          { id: 'uuid', url: 'https://cloudinary.com/image1.jpg' },
          { id: 'uuid', url: 'https://cloudinary.com/image2.jpg' },
        ],
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Validation error (e.g., less than 2 images)',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async create(
    @Body() createPostDto: CreatePostDto,
    @GetUser() user: User,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    interface UploadedFile extends Express.Multer.File {
      path: string;
      filename: string;
    }

    this.logger.log('=== CREATE POST ===');
    this.logger.log(`User: ${user.id} (${user.phoneNumber})`);
    this.logger.log(`Body: ${JSON.stringify(createPostDto)}`);
    this.logger.log(`Files count: ${files?.length || 0}`);

    if (!files || files.length === 0) {
      this.logger.warn('No files uploaded');
    } else {
      files.forEach((file, index) => {
        this.logger.log(`File ${index + 1}: ${file.originalname} -> ${file.filename} (${file.size} bytes, ${file.mimetype})`);
      });
    }

    const pictures = (files || []).map((file: UploadedFile) => ({
      url: getImageUrl(file),
    }));

    this.logger.log(`Pictures to save: ${pictures.length}`);

    const result = await this.postService.create(
      {
        ...createPostDto,
        pictures,
      },
      user,
    );
    
    this.logger.log(`Post created successfully: ${result.id}`);
    return result;
  }

  @Get('feed/search')
  @ApiOperation({ 
    summary: 'Search and filter products',
    description: `
Search and filter products with multiple criteria:

**Search Options:**
- **q**: Keyword search (title, description, brand, category, **seller name, username, phone**)
- **category**: Filter by category (Clothing, Shoes, Accessories, etc.)
- **brand**: Filter by brand name
- **size**: Filter by size (XS, S, M, L, XL, XXL, ONE_SIZE)
- **color**: Filter by color
- **location**: Filter by location
- **minPrice**: Minimum price filter
- **maxPrice**: Maximum price filter
- **styleTags**: Filter by style tags (casual, formal, vintage, etc.)

**Pagination:**
- **page**: Page number (default: 1)
- **limit**: Items per page (default: 20, max: 50)

**Examples:**
- Search dresses: \`?q=dress\`
- Search seller by name: \`?q=John Doe\`
- Search seller by username: \`?q=johndoe\`
- Search seller by phone: \`?q=+250788123456\`
- Filter by category and price: \`?category=Clothing&minPrice=10000&maxPrice=50000\`
- Filter by size and color: \`?size=M&color=BLUE\`
- Search brand: \`?q=Zara&category=Clothing\`
    `,
  })
  @ApiQuery({ name: 'q', description: 'Search keyword', required: false, example: 'dress' })
  @ApiQuery({ name: 'category', description: 'Filter by category', required: false, example: 'Clothing' })
  @ApiQuery({ name: 'brand', description: 'Filter by brand', required: false, example: 'Zara' })
  @ApiQuery({ name: 'size', description: 'Filter by size', required: false, enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'ONE_SIZE'] })
  @ApiQuery({ name: 'color', description: 'Filter by color', required: false, enum: ['BLACK', 'WHITE', 'RED', 'BLUE', 'GREEN', 'YELLOW', 'ORANGE', 'PURPLE', 'PINK', 'BROWN', 'GRAY', 'BEIGE', 'NAVY', 'GOLD', 'SILVER', 'MULTICOLOR', 'OTHER'] })
  @ApiQuery({ name: 'location', description: 'Filter by location', required: false, example: 'Kigali' })
  @ApiQuery({ name: 'minPrice', description: 'Minimum price', required: false, example: 10000, type: Number })
  @ApiQuery({ name: 'maxPrice', description: 'Maximum price', required: false, example: 100000, type: Number })
  @ApiQuery({ name: 'styleTags', description: 'Filter by style tags (comma-separated)', required: false, example: 'casual,summer' })
  @ApiQuery({ name: 'page', description: 'Page number', required: false, example: 1, type: Number })
  @ApiQuery({ name: 'limit', description: 'Items per page', required: false, example: 20, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Search results retrieved successfully',
    schema: {
      example: {
        data: [
          {
            id: 'uuid',
            title: 'Summer Floral Dress',
            description: 'Beautiful summer dress...',
            price: 45000,
            category: 'Clothing',
            brand: 'Zara',
            size: 'M',
            color: 'BLUE',
            condition: 'NEW',
            location: 'Kigali',
            pictures: [{ id: 'uuid', url: '/uploads/abc123.jpg' }],
          }
        ],
        total: 50,
        page: 1,
        lastPage: 3,
      },
    },
  })
  async searchFeed(
    @Query() filters: SearchProductsDto,
  ): Promise<any> {
    return await this.postService.searchAvailableProducts(filters);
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
  @UseInterceptors(
    FilesInterceptor('images', 10, {
      storage: storage,
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB per file
      },
    }),
  )
  @ApiBearerAuth('JWT-auth')
  @ApiCookieAuth('jwt')
  @ApiOperation({
    summary:
      'Update fashion product details',
    description: `
      Update fashion product details including:
      - **Basic fields**: title, description, price, location, category
      - **Fashion fields**: brand, size, numericSize, condition, color, fabric, styleTags
      - **Status**: AVAILABLE, SOLD_OUT, ARCHIVED
      - **Images**: Add new images or replace existing ones (if replacePictures=true)

      **Note**: Only the product owner can update the product.
      **Supported image formats**: JPEG, PNG, WebP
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
    description: 'Product updated successfully',
    schema: {
      example: {
        id: 'uuid',
        title: 'Summer Floral Dress',
        description: 'Beautiful summer dress with floral pattern, made of 100% cotton. Features a flattering A-line silhouette.',
        price: 45000,
        location: 'Kigali',
        category: 'Clothing',
        brand: 'Zara',
        size: 'M',
        numericSize: '38',
        condition: 'LIKE_NEW',
        color: 'BLUE',
        fabric: '100% Cotton',
        styleTags: ['casual', 'summer', 'floral'],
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
            url: 'https://res.cloudinary.com/demo/image/upload/v123456/dress_abc123.jpg',
          },
          {
            id: 'uuid',
            url: 'https://res.cloudinary.com/demo/image/upload/v123456/dress_def456.jpg',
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
      filename: string;
    }

    this.logger.log('=== UPDATE POST ===');
    this.logger.log(`Post ID: ${id}`);
    this.logger.log(`User: ${user.id} (${user.phoneNumber})`);
    this.logger.log(`Body: ${JSON.stringify(updatePostDetailsDto)}`);
    this.logger.log(`Files count: ${files?.length || 0}`);

    // Process uploaded images if any
    if (files && files.length > 0) {
      this.logger.log(`Uploading new images: ${files.length}`);
      files.forEach((file, index) => {
        this.logger.log(`File ${index + 1}: ${file.originalname} -> ${file.filename} (${file.size} bytes, ${file.mimetype})`);
      });

      const pictures = (files as UploadedFile[]).map((file) => ({
        url: getImageUrl(file),
      }));

      updatePostDetailsDto = {
        ...updatePostDetailsDto,
        pictures: [...(updatePostDetailsDto.pictures || []), ...pictures],
      };
    }

    this.logger.log(`Final update data: ${JSON.stringify(updatePostDetailsDto)}`);

    const result = await this.postService.updatePostDetails(
      id,
      updatePostDetailsDto,
      user,
    );

    this.logger.log(`Post updated successfully: ${result.id}`);
    return result;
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

  @Post(':id/view')
  @ApiOperation({
    summary: 'Track a post detail view and return updated post data',
  })
  @ApiParam({ name: 'id', description: 'Post ID', example: 'uuid-string' })
  @ApiResponse({
    status: 200,
    description: 'Post view tracked successfully',
  })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async trackView(@Param('id') id: string) {
    return await this.postService.trackView(id);
  }

  @Post(':id/like')
  @ApiOperation({
    summary: 'Like a post and return updated post data',
  })
  @ApiParam({ name: 'id', description: 'Post ID', example: 'uuid-string' })
  @ApiResponse({
    status: 200,
    description: 'Post liked successfully',
  })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async likePost(@Param('id') id: string) {
    return await this.postService.likePost(id);
  }

  @Delete(':id/like')
  @ApiOperation({
    summary: 'Unlike a post and return updated post data',
  })
  @ApiParam({ name: 'id', description: 'Post ID', example: 'uuid-string' })
  @ApiResponse({
    status: 200,
    description: 'Post unliked successfully',
  })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async unlikePost(@Param('id') id: string) {
    return await this.postService.unlikePost(id);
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
    // Service handles image deletion
    return await this.postService.remove(id);
  }
}
