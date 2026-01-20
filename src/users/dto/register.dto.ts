import {
  IsEmail,
  IsOptional,
  IsString,
  MinLength,
  IsEnum,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AccountType } from '../entities/user.entity';

export class RegisterDto {
  @ApiProperty({
    description: 'Type of account to create',
    enum: AccountType,
    example: AccountType.INDIVIDUAL,
    examples: {
      individual: {
        value: AccountType.INDIVIDUAL,
        description: 'Personal seller account',
      },
      shop: {
        value: AccountType.SHOP,
        description: 'Business/shop account',
      },
    },
  })
  @IsEnum(AccountType)
  accountType: AccountType;

  @ApiProperty({
    description: 'Password for the account (minimum 6 characters)',
    example: 'password123',
    minLength: 6,
    examples: {
      simple: {
        value: 'password123',
        description: 'Simple password',
      },
      secure: {
        value: 'MySecure123!',
        description: 'More secure password',
      },
    },
  })
  @IsString()
  @MinLength(6)
  password: string;

  // Individual account fields
  @ApiPropertyOptional({
    description: 'First name (required for individual accounts)',
    example: 'John',
  })
  @ValidateIf((o) => o.accountType === AccountType.INDIVIDUAL)
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({
    description: 'Last name (required for individual accounts)',
    example: 'Doe',
  })
  @ValidateIf((o) => o.accountType === AccountType.INDIVIDUAL)
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({
    description: 'Phone number (required for individual accounts)',
    example: '+250788123456',
  })
  @ValidateIf((o) => o.accountType === AccountType.INDIVIDUAL)
  @IsString()
  phoneNumber?: string;

  @ApiPropertyOptional({
    description: 'Email address (optional for individual accounts)',
    example: 'john.doe@example.com',
  })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({
    description: 'Username (auto-generated if not provided)',
    example: 'johndoe123',
  })
  @IsOptional()
  @IsString()
  username?: string;

  @ApiPropertyOptional({
    description: 'Profile image URL (for individual accounts)',
    example: 'https://example.com/profile.jpg',
  })
  @IsOptional()
  @IsString()
  profileImage?: string;

  // Shop account fields (simplified)
  @ApiPropertyOptional({
    description: 'Name of the shop/business (required for shop accounts)',
    example: 'Fashion Boutique Rwanda',
    examples: {
      fashion: {
        value: 'Fashion Boutique Rwanda',
        description: 'Fashion store example',
      },
      electronics: {
        value: 'Tech Hub Electronics',
        description: 'Electronics store example',
      },
      food: {
        value: 'Mama Rose Restaurant',
        description: 'Restaurant example',
      },
    },
  })
  @ValidateIf((o) => o.accountType === AccountType.SHOP)
  @IsString()
  shopName?: string;

  @ApiPropertyOptional({
    description: 'Shop address (optional for shop accounts)',
    example: 'KN 4 Ave, Kigali, Rwanda',
    examples: {
      kigali: {
        value: 'KN 4 Ave, Kigali, Rwanda',
        description: 'Kigali address example',
      },
      butare: {
        value: 'Huye District, Southern Province, Rwanda',
        description: 'Butare address example',
      },
    },
  })
  @IsOptional()
  @IsString()
  shopAddress?: string;

  @ApiPropertyOptional({
    description: 'Shop phone number (required for shop accounts)',
    example: '+250788123456',
    examples: {
      rwandan: {
        value: '+250788123456',
        description: 'Rwandan phone number',
      },
      alternative: {
        value: '+250722987654',
        description: 'Alternative Rwandan number',
      },
    },
  })
  @ValidateIf((o) => o.accountType === AccountType.SHOP)
  @IsString()
  shopPhone?: string;

  @ApiPropertyOptional({
    description: 'Shop email address (optional for shop accounts)',
    example: 'contact@fashionboutique.rw',
    examples: {
      business: {
        value: 'contact@fashionboutique.rw',
        description: 'Business email example',
      },
      info: {
        value: 'info@techhub.rw',
        description: 'Info email example',
      },
    },
  })
  @IsOptional()
  @IsEmail()
  shopEmail?: string;
}