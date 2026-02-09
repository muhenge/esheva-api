import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { CreatePostDto } from './dto/create-post.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostEntity } from './entities/post.entity';
import { User } from '../users/entities/user.entity';
import { Picture } from './entities/picture.entity';
import { UpdatePostDto } from './dto/update-post.dto';
import { PostStatus } from './entities/post.entity';
import { deleteFromCloudinary } from '../config/cloudinary.config';

@Injectable()
export class PostService {
  constructor(
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
    @InjectRepository(Picture)
    private readonly pictureRepository: Repository<Picture>,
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
      for (const picture of post.pictures) {
        if (picture.url) {
          const urlParts = picture.url.split('/');
          const fileName = urlParts[urlParts.length - 1];
          const publicId = fileName.split('.')[0];
          await deleteFromCloudinary(`esheva-products/${publicId}`);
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

  async findAvailableProducts(): Promise<PostEntity[]> {
    return this.postRepository.find({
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
  }

  async findAvailableProductsPaginated(page = 1, limit = 20) {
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
    return {
      data,
      total,
      page,
      lastPage: Math.ceil(total / limit),
    };
  }

  async searchAvailableProducts(q: string, page = 1, limit = 20) {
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

    return {
      data,
      total,
      page,
      lastPage: Math.ceil(total / limit),
    };
  }
}
