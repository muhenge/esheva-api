import {
  IsEmail,
  IsOptional,
  IsString,
  MinLength,
  IsPhoneNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateShopUserDto {
  @ApiPropertyOptional({
    description: 'Email address of the shop owner',
    example: 'owner@myshop.com',
  })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({
    description: 'Name of the shop/business',
    example: 'Fashion Boutique Rwanda',
  })
  @IsString()
  shopName: string;

  @ApiPropertyOptional({
    description: 'Description of the shop/business',
    example: 'We sell the latest fashion trends and accessories for men and women',
  })
  @IsOptional()
  @IsString()
  shopDescription?: string;

  @ApiProperty({
    description: 'Physical address of the shop',
    example: 'KN 4 Ave, Kigali, Rwanda',
  })
  @IsString()
  shopAddress: string;

  @ApiProperty({
    description: 'Primary phone number for the shop',
    example: '+250788123456',
  })
  @IsString()
  shopPhone: string;

  @ApiPropertyOptional({
    description: 'Business email address',
    example: 'contact@fashionboutique.rw',
  })
  @IsOptional()
  @IsEmail()
  shopEmail?: string;

  @ApiProperty({
    description: 'Password for the shop account (minimum 6 characters)',
    example: 'shoppassword123',
    minLength: 6,
  })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({
    description: 'Username for the shop (auto-generated if not provided)',
    example: 'fashionboutique_rw',
  })
  @IsOptional()
  @IsString()
  username?: string;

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

  @ApiProperty({
    description: 'Owner first name',
    example: 'Marie',
  })
  @IsString()
  firstName: string;

  @ApiProperty({
    description: 'Owner last name',
    example: 'Uwimana',
  })
  @IsString()
  lastName: string;

  @ApiPropertyOptional({
    description: 'Owner personal phone (different from shop phone)',
    example: '+250788654321',
  })
  @IsOptional()
  @IsString()
  phoneNumber?: string;
}
