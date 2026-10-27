import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
  OnModuleInit,
  // Inject,
} from '@nestjs/common';
// import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { CreatePostDto } from './dto/create-post.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostEntity } from './entities/post.entity';
import { User } from '../users/entities/user.entity';
import { Picture } from './entities/picture.entity';
import { UpdatePostDto } from './dto/update-post.dto';
import { PostStatus } from './entities/post.entity';
import { deleteImage, deleteMultipleImages } from '../config/storage.config';
// import { Cache } from 'cache-manager';
import {
  PostPaginatedResult,
  PostCursorPaginatedResult,
} from './types/post.types';
import { UpdatePostDetailsDto } from './dto/update-post-details.dto';
import { SearchProductsDto } from './dto/search-products.dto';

@Injectable()
export class PostService implements OnModuleInit {
  private readonly logger = new Logger(PostService.name);

  constructor(
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
    @InjectRepository(Picture)
    private readonly pictureRepository: Repository<Picture>,
    // @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.postRepository.query(
        'ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "likes" integer NOT NULL DEFAULT 0',
      );
    } catch (error: any) {
      this.logger.warn(
        `Could not auto-ensure likes column on posts table: ${error?.message || error}`,
      );
    }
  }

  private addViewCount(
    post: PostEntity,
  ): PostEntity & { viewCount: number; likeCount: number } {
    return {
      ...post,
      viewCount: Number(post.views ?? 0),
      likeCount: Number(post.likes ?? 0),
    };
  }

  private async deletePostImagesFromStorage(pictures: Picture[] | undefined, errorLogPrefix = 'Error deleting images'): Promise<void> {
    if (!pictures || pictures.length === 0) return;

    const imageUrls = pictures.filter((p) => p.url).map((p) => p.url);
    if (imageUrls.length === 0) return;

    try {
      await deleteMultipleImages(imageUrls);
    } catch (error: any) {
      console.error(`${errorLogPrefix}:`, error.message);
    }
  }

  async create(createPostDto: CreatePostDto, user: User): Promise<PostEntity> {
    const post = this.postRepository.create({
      ...createPostDto,
      author: user,
      authorId: user.id,
    });

    const savedPost = await this.postRepository.save(post);

    if (createPostDto.pictures && createPostDto.pictures.length > 0) {
      const pictures = createPostDto.pictures.map((picture) =>
        this.pictureRepository.create({
          url: picture.url,
          postId: savedPost.id,
        }),
      );
      await this.pictureRepository.save(pictures);
    }

    const foundPost = await this.postRepository.findOne({
      where: { id: savedPost.id },
      relations: ['pictures', 'author'],
    });

    if (!foundPost) {
      throw new NotFoundException('Post not found after creation');
    }

    return this.addViewCount(foundPost);
  }

  async findAll(includeInactiveAuthors = false): Promise<PostEntity[]> {
    if (includeInactiveAuthors) {
      // Admin functionality - return all posts regardless of author status
      const posts = await this.postRepository.find({
        relations: ['pictures', 'author'],
      });
      return posts.map((post) => this.addViewCount(post));
    } else {
      // Default behavior - only return posts from active, non-blocked, non-deleted authors
      const posts = await this.postRepository.find({
        where: {
          author: {
            isActive: true,
            isBlocked: false,
            isDeleted: false,
          },
        },
        relations: ['pictures', 'author'],
      });
      return posts.map((post) => this.addViewCount(post));
    }
  }

  async findOne(id: string, checkAuthorStatus = true): Promise<PostEntity> {
    let post: PostEntity | null;

    if (checkAuthorStatus) {
      post = await this.postRepository.findOne({
        where: {
          id,
          author: {
            isActive: true,
            isBlocked: false,
            isDeleted: false,
          },
        },
        relations: ['pictures', 'author'],
      });
    } else {
      // Return post regardless of author status (for admin use)
      post = await this.postRepository.findOne({
        where: { id },
        relations: ['pictures', 'author'],
      });
    }

    if (!post) {
      throw new NotFoundException(`Post with ID ${id} not found`);
    }

    return this.addViewCount(post);
  }

  async trackView(id: string, checkAuthorStatus = true): Promise<PostEntity> {
    const post = await this.findOne(id, checkAuthorStatus);

    await this.postRepository.increment({ id: post.id }, 'views', 1);

    return this.findOne(id, checkAuthorStatus);
  }

  async likePost(id: string, checkAuthorStatus = true): Promise<PostEntity> {
    const post = await this.findOne(id, checkAuthorStatus);

    await this.postRepository.increment({ id: post.id }, 'likes', 1);

    return this.findOne(id, checkAuthorStatus);
  }

  async unlikePost(id: string, checkAuthorStatus = true): Promise<PostEntity> {
    const post = await this.findOne(id, checkAuthorStatus);

    if ((post.likes ?? 0) > 0) {
      await this.postRepository.decrement({ id: post.id }, 'likes', 1);
    }

    return this.findOne(id, checkAuthorStatus);
  }

  async remove(id: string): Promise<void> {
    const post = await this.postRepository.findOne({
      where: { id },
      relations: ['pictures'],
    });
    if (!post) {
      throw new NotFoundException(`Post with ID ${id} not found`);
    }

    // Delete images from storage
    await this.deletePostImagesFromStorage(post.pictures);

    await this.postRepository.delete(id);
  }

  async updateStatus(
    id: string,
    updatePostDto: UpdatePostDto,
    user: User,
  ): Promise<PostEntity> {
    const post = await this.postRepository.findOne({
      where: { id },
      relations: ['author', 'pictures'],
    });
    if (!post) {
      throw new NotFoundException(`Post with ID ${id} not found`);
    }
    if (post.authorId !== user.id) {
      throw new ForbiddenException(
        'You are not authorized to update this post',
      );
    }
    if (updatePostDto.status) {
      post.status = updatePostDto.status;
      if (updatePostDto.status === PostStatus.SOLD_OUT) {
        post.soldOutAt = new Date();
      } else {
        post.soldOutAt = undefined;
      }
    }
    await this.postRepository.save(post);
    return this.addViewCount(post);
  }

  async updatePostDetails(
    id: string,
    updatePostDetailsDto: UpdatePostDetailsDto,
    user: User,
  ): Promise<PostEntity> {
    const post = await this.postRepository.findOne({
      where: { id },
      relations: ['author', 'pictures'],
    });
    if (!post) {
      throw new NotFoundException(`Post with ID ${id} not found`);
    }
    if (post.authorId !== user.id) {
      throw new ForbiddenException(
        'You are not authorized to update this post',
      );
    }

    // Update basic fields
    if (updatePostDetailsDto.title !== undefined) {
      post.title = updatePostDetailsDto.title;
    }
    if (updatePostDetailsDto.description !== undefined) {
      post.description = updatePostDetailsDto.description;
    }
    if (updatePostDetailsDto.price !== undefined) {
      post.price = updatePostDetailsDto.price;
    }
    if (updatePostDetailsDto.location !== undefined) {
      post.location = updatePostDetailsDto.location;
    }
    if (updatePostDetailsDto.category !== undefined) {
      post.category = updatePostDetailsDto.category;
    }
    if (updatePostDetailsDto.brand !== undefined) {
      post.brand = updatePostDetailsDto.brand;
    }
    if (updatePostDetailsDto.size !== undefined) {
      post.size = updatePostDetailsDto.size;
    }
    if (updatePostDetailsDto.numericSize !== undefined) {
      post.numericSize = updatePostDetailsDto.numericSize;
    }
    if (updatePostDetailsDto.condition !== undefined) {
      post.condition = updatePostDetailsDto.condition;
    }
    if (updatePostDetailsDto.color !== undefined) {
      post.color = updatePostDetailsDto.color;
    }
    if (updatePostDetailsDto.fabric !== undefined) {
      post.fabric = updatePostDetailsDto.fabric;
    }
    if (updatePostDetailsDto.styleTags !== undefined) {
      post.styleTags = updatePostDetailsDto.styleTags;
    }
    if (updatePostDetailsDto.status !== undefined) {
      post.status = updatePostDetailsDto.status;
      if (updatePostDetailsDto.status === PostStatus.SOLD_OUT) {
        post.soldOutAt = new Date();
      } else {
        post.soldOutAt = undefined;
      }
    }

    // Handle picture updates
    if (updatePostDetailsDto.pictures && updatePostDetailsDto.pictures.length > 0) {
      // If replacePictures is true, remove existing pictures first
      if (updatePostDetailsDto.replacePictures) {
        if (post.pictures && post.pictures.length > 0) {
          // Delete old images from storage
          await this.deletePostImagesFromStorage(post.pictures, 'Error deleting old images');

          // Remove old pictures from database
          await this.pictureRepository.remove(post.pictures);
        }
      }

      // Add new pictures
      const newPictures = updatePostDetailsDto.pictures.map((picture) =>
        this.pictureRepository.create({
          url: picture.url,
          postId: post.id,
        }),
      );
      await this.pictureRepository.save(newPictures);
    }

    await this.postRepository.save(post);

    // Reload the post with updated relations
    const updatedPost = await this.postRepository.findOne({
      where: { id },
      relations: ['pictures', 'author'],
    });

    if (!updatedPost) {
      throw new NotFoundException(`Post with ID ${id} not found after update`);
    }

    return this.addViewCount(updatedPost);
  }

  async findAvailableProducts(): Promise<PostEntity[]> {
    // const cacheKey = 'all_available_products';
    //
    // // Try to get from cache first
    // let cachedResult = await this.cacheManager.get(cacheKey);
    // if (cachedResult) {
    //   return cachedResult as PostEntity[];
    // }

    const result = await this.postRepository.find({
      where: {
        status: PostStatus.AVAILABLE,
        author: {
          isActive: true,
          isBlocked: false,
          isDeleted: false,
        },
      },
      relations: ['pictures', 'author'],
      order: { createdAt: 'DESC' },
    });

    // // Cache the result for 30 seconds
    // await this.cacheManager.set(cacheKey, result, 30000);

    return result.map((post) => this.addViewCount(post));
  }

  async findAvailableProductsPaginated(page = 1, limit = 20): Promise<PostPaginatedResult> {
    // // Create a cache key based on page and limit
    // const cacheKey = `available_products_paginated_${page}_${limit}`;
    //
    // // Try to get from cache first
    // let cachedResult = await this.cacheManager.get(cacheKey);
    // if (cachedResult) {
    //   return cachedResult as PostPaginatedResult;
    // }

    limit = Math.min(limit, 50);
    const [data, total] = await this.postRepository.findAndCount({
      where: {
        status: PostStatus.AVAILABLE,
        author: {
          isActive: true,
          isBlocked: false,
          isDeleted: false,
        },
      },
      relations: ['pictures', 'author'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const result = {
      data: data.map((post) => this.addViewCount(post)),
      total,
      page,
      lastPage: Math.ceil(total / limit),
    };

    // // Cache the result for 30 seconds
    // await this.cacheManager.set(cacheKey, result, 30000);

    return result;
  }

  // Cursor-based pagination for better performance with large datasets
  async findAvailableProductsCursor(
    limit: number = 20,
    cursor?: string, // ID of the last item from the previous page
  ): Promise<PostCursorPaginatedResult> {
    // const cacheKey = `available_products_cursor_${limit}_${cursor || 'start'}`;
    //
    // // Try to get from cache first
    // let cachedResult = await this.cacheManager.get(cacheKey);
    // if (cachedResult) {
    //   return cachedResult as PostCursorPaginatedResult;
    // }

    limit = Math.min(limit, 50);

    const queryBuilder = this.postRepository
      .createQueryBuilder('post')
      .innerJoinAndSelect('post.author', 'author',
        'author.isActive = :isActive AND author.isBlocked = :isBlocked AND author.isDeleted = :isDeleted',
        { isActive: true, isBlocked: false, isDeleted: false })
      .leftJoinAndSelect('post.pictures', 'picture')
      .where('post.status = :status', { status: PostStatus.AVAILABLE })
      .orderBy('post.createdAt', 'DESC')
      .addOrderBy('post.id', 'DESC') // Secondary sort by ID to ensure consistent ordering
      .limit(limit + 1); // Get one extra to determine if there's a next page

    if (cursor) {
      // Get the cursor post to determine its creation date for comparison
      const cursorPost = await this.postRepository.findOne({
        where: { id: cursor },
        select: ['createdAt', 'id']
      });

      if (cursorPost) {
        // Add condition to get posts created before the cursor post
        queryBuilder.andWhere(
          '(post.createdAt < :cursorDate OR (post.createdAt = :cursorDate AND post.id < :cursorId))',
          {
            cursorDate: cursorPost.createdAt,
            cursorId: cursor
          }
        );
      }
    }

    const results = await queryBuilder.getMany();
    const hasNext = results.length > limit;

    if (hasNext) {
      results.pop(); // Remove the extra item
    }

    const result = {
      data: results.map((post) => this.addViewCount(post)),
      hasNext,
      nextCursor: hasNext ? results[results.length - 1]?.id : null
    };

    // // Cache the result for 30 seconds
    // await this.cacheManager.set(cacheKey, result, 30000);

    return result;
  }

  async searchAvailableProducts(filters: SearchProductsDto): Promise<PostPaginatedResult> {
    const { q, category, brand, size, color, location, minPrice, maxPrice, styleTags, page = 1, limit = 20 } = filters;

    const safeLimit = Math.min(limit, 50);

    const queryBuilder = this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.pictures', 'picture')
      .leftJoinAndSelect('post.author', 'author')
      .where('post.status = :status', { status: PostStatus.AVAILABLE })
      .andWhere(
        'author.isActive = :isActive AND author.isBlocked = :isBlocked AND author.isDeleted = :isDeleted',
        { isActive: true, isBlocked: false, isDeleted: false },
      );

    // Case-insensitive search by keyword (title, description, brand, category, seller info)
    if (q) {
      const searchPattern = `%${q.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(post.title) LIKE :q OR LOWER(post.description) LIKE :q OR LOWER(post.brand) LIKE :q OR LOWER(post.category) LIKE :q OR LOWER(author.firstName) LIKE :q OR LOWER(author.lastName) LIKE :q OR LOWER(author.username) LIKE :q OR LOWER(author.phoneNumber) LIKE :q)',
        { q: searchPattern },
      );
    }

    // Case-insensitive filter by category
    if (category) {
      queryBuilder.andWhere('LOWER(post.category) = :category', { category: category.toLowerCase() });
    }

    // Case-insensitive filter by brand
    if (brand) {
      queryBuilder.andWhere('LOWER(post.brand) = :brand', { brand: brand.toLowerCase() });
    }

    // Filter by size (enum, exact match)
    if (size) {
      queryBuilder.andWhere('post.size = :size', { size });
    }

    // Filter by color (enum, exact match)
    if (color) {
      queryBuilder.andWhere('post.color = :color', { color });
    }

    // Case-insensitive filter by location
    if (location) {
      queryBuilder.andWhere('LOWER(post.location) LIKE :location', { location: `%${location.toLowerCase()}%` });
    }

    // Filter by price range
    if (minPrice !== undefined) {
      queryBuilder.andWhere('post.price >= :minPrice', { minPrice });
    }
    if (maxPrice !== undefined) {
      queryBuilder.andWhere('post.price <= :maxPrice', { maxPrice });
    }

    // Case-insensitive filter by style tags
    if (styleTags && styleTags.length > 0) {
      const styleConditions = styleTags.map((tag, index) => `LOWER(post.styleTags) LIKE :styleTag${index}`);
      const styleParams: any = {};
      styleTags.forEach((tag, index) => {
        styleParams[`styleTag${index}`] = `%${tag.toLowerCase()}%`;
      });
      queryBuilder.andWhere(`(${styleConditions.join(' OR ')})`, styleParams);
    }

    queryBuilder
      .orderBy('post.createdAt', 'DESC')
      .skip((page - 1) * safeLimit)
      .take(safeLimit);

    const [data, total] = await queryBuilder.getManyAndCount();

    const result = {
      data: data.map((post) => this.addViewCount(post)),
      total,
      page,
      lastPage: Math.ceil(total / safeLimit),
    };

    return result;
  }
}
