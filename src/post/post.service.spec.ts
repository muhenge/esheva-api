import { Test, TestingModule } from '@nestjs/testing';
import { PostService } from './post.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PostEntity, PostStatus } from './entities/post.entity';
import { Picture } from './entities/picture.entity';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { User, UserRole, AccountType } from '../users/entities/user.entity';

describe('PostService', () => {
  let service: PostService;
  let postRepository: any;
  let pictureRepository: any;

  const mockUser: User = {
    id: 'user-uuid-1',
    firstName: 'Alice',
    lastName: 'Test',
    email: 'alice@test.com',
    username: 'alicetest',
    slug: 'alicetest',
    phoneNumber: '+250788111111',
    isActive: true,
    isAdmin: false,
    isApproved: true,
    isBlocked: false,
    isDeleted: false,
    role: UserRole.SELLER,
    accountType: AccountType.INDIVIDUAL,
  } as User;

  const mockPost: PostEntity = {
    id: 'post-uuid-1',
    title: 'Floral Summer Dress',
    description: 'Beautiful cotton dress',
    price: 25000,
    status: PostStatus.AVAILABLE,
    views: 5,
    likes: 2,
    authorId: mockUser.id,
    author: mockUser,
    pictures: [{ id: 'pic-1', url: 'https://test.com/image.webp', postId: 'post-uuid-1' } as Picture],
    createdAt: new Date(),
    updatedAt: new Date(),
  } as PostEntity;

  beforeEach(async () => {
    postRepository = {
      create: jest.fn().mockImplementation((dto) => dto),
      save: jest.fn().mockImplementation((post) => Promise.resolve({ ...post, id: post.id || 'post-uuid-1' })),
      findOne: jest.fn(),
      find: jest.fn(),
      findAndCount: jest.fn(),
      increment: jest.fn().mockResolvedValue({ affected: 1 }),
      decrement: jest.fn().mockResolvedValue({ affected: 1 }),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
      query: jest.fn().mockResolvedValue([]),
    };

    pictureRepository = {
      create: jest.fn().mockImplementation((dto) => dto),
      save: jest.fn().mockResolvedValue([]),
      find: jest.fn().mockResolvedValue([]),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostService,
        {
          provide: getRepositoryToken(PostEntity),
          useValue: postRepository,
        },
        {
          provide: getRepositoryToken(Picture),
          useValue: pictureRepository,
        },
      ],
    }).compile();

    service = module.get<PostService>(PostService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a post with author and picture relations', async () => {
      const createDto = {
        title: 'Floral Summer Dress',
        price: 25000,
        pictures: [{ url: 'https://test.com/image.webp' }],
      };

      postRepository.findOne.mockResolvedValueOnce({
        ...mockPost,
        title: createDto.title,
        price: createDto.price,
      });

      const result = await service.create(createDto as any, mockUser);

      expect(postRepository.create).toHaveBeenCalled();
      expect(postRepository.save).toHaveBeenCalled();
      expect(pictureRepository.create).toHaveBeenCalledWith({
        url: 'https://test.com/image.webp',
        postId: 'post-uuid-1',
      });
      expect(result.title).toBe('Floral Summer Dress');
      expect((result as any).viewCount).toBe(5);
      expect((result as any).likeCount).toBe(2);
    });

    it('should throw NotFoundException if post is not found after save', async () => {
      postRepository.findOne.mockResolvedValueOnce(null);

      await expect(
        service.create({ title: 'Dress', price: 1000 } as any, mockUser),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findOne', () => {
    it('should return a post with viewCount and likeCount', async () => {
      postRepository.findOne.mockResolvedValueOnce(mockPost);

      const result = await service.findOne('post-uuid-1');

      expect(result.id).toBe('post-uuid-1');
      expect((result as any).viewCount).toBe(5);
      expect((result as any).likeCount).toBe(2);
    });

    it('should throw NotFoundException when post does not exist', async () => {
      postRepository.findOne.mockResolvedValueOnce(null);

      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('trackView', () => {
    it('should increment post views by 1', async () => {
      postRepository.findOne
        .mockResolvedValueOnce(mockPost)
        .mockResolvedValueOnce({ ...mockPost, views: 6 });

      const result = await service.trackView('post-uuid-1');

      expect(postRepository.increment).toHaveBeenCalledWith({ id: 'post-uuid-1' }, 'views', 1);
      expect((result as any).viewCount).toBe(6);
    });
  });

  describe('likePost and unlikePost', () => {
    it('should increment likes count', async () => {
      postRepository.findOne
        .mockResolvedValueOnce(mockPost)
        .mockResolvedValueOnce({ ...mockPost, likes: 3 });

      const result = await service.likePost('post-uuid-1');

      expect(postRepository.increment).toHaveBeenCalledWith({ id: 'post-uuid-1' }, 'likes', 1);
      expect((result as any).likeCount).toBe(3);
    });

    it('should decrement likes count when likes > 0', async () => {
      postRepository.findOne
        .mockResolvedValueOnce(mockPost)
        .mockResolvedValueOnce({ ...mockPost, likes: 1 });

      const result = await service.unlikePost('post-uuid-1');

      expect(postRepository.decrement).toHaveBeenCalledWith({ id: 'post-uuid-1' }, 'likes', 1);
      expect((result as any).likeCount).toBe(1);
    });
  });

  describe('updateStatus', () => {
    it('should update post status and set soldOutAt when marking as SOLD_OUT', async () => {
      postRepository.findOne.mockResolvedValueOnce({ ...mockPost });

      const result = await service.updateStatus(
        'post-uuid-1',
        { status: PostStatus.SOLD_OUT },
        mockUser,
      );

      expect(result.status).toBe(PostStatus.SOLD_OUT);
      expect(result.soldOutAt).toBeDefined();
      expect(postRepository.save).toHaveBeenCalled();
    });

    it('should throw ForbiddenException if user is not the author', async () => {
      postRepository.findOne.mockResolvedValueOnce({ ...mockPost, authorId: 'other-user' });

      await expect(
        service.updateStatus('post-uuid-1', { status: PostStatus.SOLD_OUT }, mockUser),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('remove', () => {
    it('should delete post and associated images', async () => {
      postRepository.findOne.mockResolvedValueOnce(mockPost);

      await service.remove('post-uuid-1');

      expect(postRepository.delete).toHaveBeenCalledWith('post-uuid-1');
    });

    it('should throw NotFoundException when deleting non-existent post', async () => {
      postRepository.findOne.mockResolvedValueOnce(null);

      await expect(service.remove('non-existent')).rejects.toThrow(NotFoundException);
    });
  });
});
