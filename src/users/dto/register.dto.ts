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
  })
  @IsEnum(AccountType)
  accountType: AccountType;

  // Common fields for both account types
  @ApiProperty({
    description: 'First name (for individual) or Owner first name (for shop)',
    example: 'John',
  })
  @IsString()
  firstName: string;

  @ApiProperty({
    description: 'Last name (for individual) or Owner last name (for shop)',
    example: 'Doe',
  })
  @IsString()
  lastName: string;

  @ApiProperty({
    description: 'Password for the account (minimum 6 characters)',
    example: 'password123',
    minLength: 6,
  })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({
    description: 'Email address (optional)',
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

  // Individual account fields
  @ApiPropertyOptional({
    description: 'Phone number (required for individual accounts)',
    example: '+250788123456',
  })
  @ValidateIf(o => o.accountType === AccountType.INDIVIDUAL)
  @IsString()
  phoneNumber?: string;

  @ApiPropertyOptional({
    description: 'Profile image URL (for individual accounts)',
    example: 'https://example.com/profile.jpg',
  })
  @IsOptional()
  @IsString()
  profileImage?: string;

  // Shop account fields
  @ApiPropertyOptional({
    description: 'Name of the shop/business (required for shop accounts)',
    example: 'Fashion Boutique Rwanda',
  })
  @ValidateIf(o => o.accountType === AccountType.SHOP)
  @IsString()
  shopName?: string;

  @ApiPropertyOptional({
    description: 'Description of the shop/business',
    example: 'We sell the latest fashion trends and accessories',
  })
  @IsOptional()
  @IsString()
  shopDescription?: string;

  @ApiPropertyOptional({
    description: 'Physical address of the shop (required for shop accounts)',
    example: 'KN 4 Ave, Kigali, Rwanda',
  })
  @ValidateIf(o => o.accountType === AccountType.SHOP)
  @IsString()
  shopAddress?: string;

  @ApiPropertyOptional({
    description: 'Business phone number (required for shop accounts)',
    example: '+250788123456',
  })
  @ValidateIf(o => o.accountType === AccountType.SHOP)
  @IsString()
  shopPhone?: string;

  @ApiPropertyOptional({
    description: 'Business email address',
    example: 'contact@fashionboutique.rw',
  })
  @IsOptional()
  @IsEmail()
  shopEmail?: string;

  @ApiPropertyOptional({
    description: 'Shop logo URL',
    example: 'https://example.com/shop-logo.jpg',
  })
  @IsOptional()
  @IsString()
  shopLogo?: string;

  @ApiPropertyOptional({
    description: 'Business license number or registration',
    example: 'BL-2023-001234',
  })
  @IsOptional()
  @IsString()
  businessLicense?: string;

  @ApiPropertyOptional({
    description: 'Owner personal phone (for shop accounts, different from shop phone)',
    example: '+250788654321',
  })
  @IsOptional()
  @IsString()
  ownerPhone?: string;
}