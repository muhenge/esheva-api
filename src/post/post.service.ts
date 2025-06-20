import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePostDto } from './dto/create-post.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostEntity } from './entities/post.entity';
import { User } from '../users/entities/user.entity';
import { Picture } from './entities/picture.entity';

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

  async findAll(): Promise<PostEntity[]> {
    return this.postRepository.find({
      relations: ['pictures', 'author'],
    });
  }

  async findOne(id: string): Promise<PostEntity> {
    const post = await this.postRepository.findOne({
      where: { id },
      relations: ['pictures', 'author'],
    });

    if (!post) {
      throw new NotFoundException(`Post with ID ${id} not found`);
    }

    return post;
  }

  async remove(id: string): Promise<void> {
    const result = await this.postRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Post with ID ${id} not found`);
    }
  }
}
