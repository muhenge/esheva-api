import {
  Injectable,
  NotFoundException,
  ForbiddenException,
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
import { deleteFromCloudinary, deleteMultipleFromCloudinary } from '../config/cloudinary.config';
// import { Cache } from 'cache-manager';
import {
  PostPaginatedResult,
  PostCursorPaginatedResult,
} from './types/post.types';
import { UpdatePostDetailsDto } from './dto/update-post-details.dto';

@Injectable()
export class PostService {
  constructor(
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
    @InjectRepository(Picture)
    private readonly pictureRepository: Repository<Picture>,
    // @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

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

    return foundPost;
  }

  async findAll(includeInactiveAuthors = false): Promise<PostEntity[]> {
    if (includeInactiveAuthors) {
      // Admin functionality - return all posts regardless of author status
      return this.postRepository.find({
        relations: ['pictures', 'author'],
      });
    } else {
      // Default behavior - only return posts from active, non-blocked, non-deleted authors
      return this.postRepository.find({
        where: {
          author: {
            isActive: true,
            isBlocked: false,
            isDeleted: false,
          },
        },
        relations: ['pictures', 'author'],
      });
    }
  }

  async findOne(id: string, checkAuthorStatus = true): Promise<PostEntity> {
    let post: PostEntity | null;

    if (checkAuthorStatus) {
      // Only return post if author is active, not blocked, and not deleted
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

    return post;
  }

  async remove(id: string): Promise<void> {
    const post = await this.postRepository.findOne({
      where: { id },
      relations: ['pictures'],
    });
    if (!post) {
      throw new NotFoundException(`Post with ID ${id} not found`);
    }

    if (post.pictures && post.pictures.length > 0) {
      const publicIds: string[] = [];
      for (const picture of post.pictures) {
        if (picture.url) {
          const urlParts = picture.url.split('/');
          const fileName = urlParts[urlParts.length - 1];
          const publicId = fileName.split('.')[0];
          publicIds.push(`esheva-products/${publicId}`);
        }
      }

      if (publicIds.length > 0) {
        try {
          // Use batch deletion for efficiency
          await deleteMultipleFromCloudinary(publicIds);
        } catch (error) {
          // Log error but continue with database deletion to prevent partial failures
          console.error('Error deleting images from Cloudinary:', error);
        }
      }
    }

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
    return post;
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
          // Extract public IDs for Cloudinary deletion
          const publicIds: string[] = [];
          for (const picture of post.pictures) {
            if (picture.url) {
              const urlParts = picture.url.split('/');
              const fileName = urlParts[urlParts.length - 1];
              const publicId = fileName.split('.')[0];
              publicIds.push(`esheva-products/${publicId}`);
            }
          }

          if (publicIds.length > 0) {
            try {
              // Delete old images from Cloudinary
              await deleteMultipleFromCloudinary(publicIds);
            } catch (error) {
              console.error('Error deleting old images from Cloudinary:', error);
              // Continue with database operations even if Cloudinary deletion fails
            }
          }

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

    return updatedPost;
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

    return result;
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
      data,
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
      data: results,
      hasNext,
      nextCursor: hasNext ? results[results.length - 1]?.id : null
    };

    // // Cache the result for 30 seconds
    // await this.cacheManager.set(cacheKey, result, 30000);

    return result;
  }

  async searchAvailableProducts(q: string, page = 1, limit = 20): Promise<PostPaginatedResult> {
    // // Create a cache key based on search parameters
    // const cacheKey = `search_available_products_${q || 'all'}_${page}_${limit}`;
    //
    // // Try to get from cache first
    // let cachedResult = await this.cacheManager.get(cacheKey);
    // if (cachedResult) {
    //   return cachedResult as PostPaginatedResult;
    // }

    limit = Math.min(limit, 50);
    const queryBuilder = this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.pictures', 'picture')
      .leftJoinAndSelect('post.author', 'author')
      .where('post.status = :status', { status: PostStatus.AVAILABLE })
      .andWhere(
        'author.isActive = :isActive AND author.isBlocked = :isBlocked AND author.isDeleted = :isDeleted',
        { isActive: true, isBlocked: false, isDeleted: false },
      );

    if (q) {
      queryBuilder.andWhere(
        '(author.firstName LIKE :q OR author.lastName LIKE :q OR author.phoneNumber LIKE :q)',
        { q: `%${q}%` },
      );
    }

    queryBuilder
      .orderBy('post.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    const result = {
      data,
      total,
      page,
      lastPage: Math.ceil(total / limit),
    };

    // // Cache the result for 15 seconds (shorter for search results)
    // await this.cacheManager.set(cacheKey, result, 15000);

    return result;
  }
}
