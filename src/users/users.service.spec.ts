import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User, AccountType, UserRole } from './entities/user.entity';
import { PostEntity } from '../post/entities/post.entity';
import { Picture } from '../post/entities/picture.entity';
import { BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

describe('UsersService', () => {
  let service: UsersService;
  let userRepository: any;
  let postRepository: any;
  let pictureRepository: any;

  beforeEach(async () => {
    userRepository = {
      findOne: jest.fn(),
      create: jest.fn().mockImplementation((dto) => dto),
      save: jest.fn().mockImplementation((user) => Promise.resolve({ ...user, id: user.id || 'user-uuid-1' })),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      createQueryBuilder: jest.fn(),
    };

    postRepository = {
      findAndCount: jest.fn().mockResolvedValue([[], 0]),
      findOne: jest.fn(),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };

    pictureRepository = {
      find: jest.fn().mockResolvedValue([]),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: userRepository,
        },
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

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('registerUserSimple - INDIVIDUAL', () => {
    it('should successfully register an individual account', async () => {
      userRepository.findOne.mockResolvedValue(null); // No duplicates

      const dto = {
        accountType: AccountType.INDIVIDUAL,
        firstName: 'Jane',
        lastName: 'Doe',
        phoneNumber: '+250788000001',
        password: 'password123',
      };

      const result = await service.registerUserSimple(dto as any);

      expect(userRepository.create).toHaveBeenCalled();
      expect(userRepository.save).toHaveBeenCalled();
      expect(result.message).toBe('Individual account created successfully.');
      expect((result.user as any).phoneNumber).toBe('+250788000001');
    });

    it('should throw BadRequestException if firstName is missing', async () => {
      const dto = {
        accountType: AccountType.INDIVIDUAL,
        lastName: 'Doe',
        phoneNumber: '+250788000001',
        password: 'password123',
      };

      await expect(service.registerUserSimple(dto as any)).rejects.toThrow(
        new BadRequestException('First name is required for individual accounts.'),
      );
    });

    it('should throw BadRequestException if phone number is already registered', async () => {
      userRepository.findOne.mockResolvedValueOnce({ id: 'existing-id' });

      const dto = {
        accountType: AccountType.INDIVIDUAL,
        firstName: 'Jane',
        lastName: 'Doe',
        phoneNumber: '+250788000001',
        password: 'password123',
      };

      await expect(service.registerUserSimple(dto as any)).rejects.toThrow(
        new BadRequestException('Phone number already registered.'),
      );
    });
  });

  describe('registerUserSimple - SHOP', () => {
    it('should successfully register a shop account', async () => {
      userRepository.findOne.mockResolvedValue(null); // No duplicates

      const dto = {
        accountType: AccountType.SHOP,
        shopName: 'Kigali Fashion Hub',
        shopPhone: '+250788000002',
        password: 'password123',
      };

      const result = await service.registerUserSimple(dto as any);

      expect(userRepository.create).toHaveBeenCalled();
      expect(userRepository.save).toHaveBeenCalled();
      expect(result.message).toBe('Shop account created successfully.');
      expect((result.user as any).shopName).toBe('Kigali Fashion Hub');
      expect(result.user.accountType).toBe(AccountType.SHOP);
    });

    it('should throw BadRequestException if shopName is missing', async () => {
      const dto = {
        accountType: AccountType.SHOP,
        shopPhone: '+250788000002',
        password: 'password123',
      };

      await expect(service.registerUserSimple(dto as any)).rejects.toThrow(
        new BadRequestException('Shop name is required for shop accounts.'),
      );
    });

    it('should throw BadRequestException if shop name already exists', async () => {
      userRepository.findOne
        .mockResolvedValueOnce(null) // Phone check passes
        .mockResolvedValueOnce({ id: 'existing-shop' }); // Shop name check fails

      const dto = {
        accountType: AccountType.SHOP,
        shopName: 'Existing Shop',
        shopPhone: '+250788000002',
        password: 'password123',
      };

      await expect(service.registerUserSimple(dto as any)).rejects.toThrow(
        new BadRequestException('Shop name already exists.'),
      );
    });
  });

  describe('validateUser', () => {
    it('should throw UnauthorizedException if user does not exist', async () => {
      userRepository.findOne.mockResolvedValueOnce(null);

      await expect(
        service.validateUser('+250788000001', 'password123'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password does not match', async () => {
      const hashedPassword = await bcrypt.hash('correctPassword', 10);
      userRepository.findOne.mockResolvedValueOnce({
        id: 'user-1',
        phoneNumber: '+250788000001',
        password: hashedPassword,
        isActive: true,
        isBlocked: false,
        isDeleted: false,
      });

      await expect(
        service.validateUser('+250788000001', 'wrongPassword'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
