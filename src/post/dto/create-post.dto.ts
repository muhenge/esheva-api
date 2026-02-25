import {
  IsString,
  IsNumber,
  IsOptional,
  Min,
  IsNotEmpty,
  IsArray,
  ValidateNested,
  IsEnum,
  ArrayMinSize,
  ArrayMaxSize,
  MaxLength,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Condition, Size, Color } from '../entities/post.entity';

export class CreatePictureDto {
  @ApiProperty({
    description: 'URL of the picture',
    example: 'https://example.com/image.jpg',
  })
  @IsString()
  @IsNotEmpty()
  url: string;
}

export class CreatePostDto {
  @ApiProperty({
    description: 'Title of the fashion product',
    example: 'Summer Floral Dress',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({
    description: 'Detailed description including fabric, style, and features',
    example: 'Beautiful summer dress with floral pattern, made of 100% cotton. Features a flattering A-line silhouette and adjustable straps.',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Price of the product',
    example: 45000,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  @Transform(({ value }) => Number(value))
  price: number;

  @ApiPropertyOptional({
    description: 'Location where the product is available',
    example: 'Kigali, Rwanda',
  })
  @IsString()
  @IsOptional()
  location?: string;

  @ApiPropertyOptional({
    description: 'Category of the product (Clothing, Shoes, Accessories, etc.)',
    example: 'Clothing',
  })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'Brand name of the product',
    example: 'Zara',
  })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  brand?: string;

  @ApiPropertyOptional({
    description: 'Size of the product (S, M, L, XL, etc.)',
    enum: Size,
    example: Size.M,
  })
  @IsEnum(Size)
  @IsOptional()
  size?: Size;

  @ApiPropertyOptional({
    description:
      'Numeric size for shoes or tailored items (e.g., "42", "38", "7.5")',
    example: '38',
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  numericSize?: string;

  @ApiPropertyOptional({
    description: 'Condition of the product (New, Like New, Good, Fair)',
    enum: Condition,
    example: Condition.NEW,
  })
  @IsEnum(Condition)
  @IsOptional()
  condition?: Condition;

  @ApiPropertyOptional({
    description: 'Color of the product',
    enum: Color,
    example: Color.BLUE,
  })
  @IsEnum(Color)
  @IsOptional()
  color?: Color;

  @ApiPropertyOptional({
    description: 'Fabric or material information',
    example: '100% Cotton',
  })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  fabric?: string;

  @ApiPropertyOptional({
    description: 'Style tags for better discoverability (casual, formal, vintage, etc.)',
    example: ['casual', 'summer', 'floral'],
    type: [String],
  })
  @IsArray()
  @IsOptional()
  @IsString({ each: true })
  @ArrayMaxSize(10)
  @Transform(({ value }) => {
    // Handle both JSON string and comma-separated string from FormData
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return value.split(',').map((s: string) => s.trim());
      }
    }
    return value;
  })
  styleTags?: string[];

  @ApiPropertyOptional({
    description: 'Array of picture URLs for the product (minimum 2, maximum 10)',
    type: [CreatePictureDto],
  })
  @IsArray()
  @IsOptional()
  @ArrayMinSize(2, { message: 'Minimum 2 product images are required' })
  @ArrayMaxSize(10, { message: 'Maximum 10 images allowed' })
  @ValidateNested({ each: true })
  @Type(() => CreatePictureDto)
  pictures?: CreatePictureDto[];
}
