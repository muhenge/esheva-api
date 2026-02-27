import {
  IsOptional,
  IsString,
  IsNumber,
  Min,
  Max,
  IsArray,
  ArrayMaxSize,
  ValidateNested,
  IsEnum,
  IsBoolean,
  ArrayMinSize,
  MaxLength,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PostStatus, Condition, Size, Color } from '../entities/post.entity';

class PictureDto {
  @IsString()
  url: string;
}

export class UpdatePostDetailsDto {
  @ApiPropertyOptional({
    description: 'Title of the fashion product',
    example: 'Summer Floral Dress',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({
    description: 'Detailed description including fabric, style, and features',
    example: 'Beautiful summer dress with floral pattern, made of 100% cotton.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Price of the product',
    example: 45000,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => {
    // Convert empty string or null to undefined (don't validate)
    if (value === '' || value === null || value === undefined) {
      return undefined;
    }
    return Number(value);
  })
  price?: number;

  @ApiPropertyOptional({
    description: 'Location where the product is available',
    example: 'Kigali, Rwanda',
  })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({
    description: 'Category of the product (Clothing, Shoes, Accessories, etc.)',
    example: 'Clothing',
  })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({
    description: 'Brand name of the product',
    example: 'Zara',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  brand?: string;

  @ApiPropertyOptional({
    description: 'Size of the product (S, M, L, XL, etc.)',
    enum: Size,
    example: Size.M,
  })
  @IsOptional()
  @IsEnum(Size)
  size?: Size;

  @ApiPropertyOptional({
    description: 'Numeric size for shoes or tailored items (e.g., "42", "38", "7.5")',
    example: '38',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  numericSize?: string;

  @ApiPropertyOptional({
    description: 'Condition of the product (New, Like New, Good, Fair)',
    enum: Condition,
    example: Condition.LIKE_NEW,
  })
  @IsOptional()
  @IsEnum(Condition)
  condition?: Condition;

  @ApiPropertyOptional({
    description: 'Color of the product',
    enum: Color,
    example: Color.RED,
  })
  @IsOptional()
  @IsEnum(Color)
  color?: Color;

  @ApiPropertyOptional({
    description: 'Fabric or material information',
    example: '100% Linen',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fabric?: string;

  @ApiPropertyOptional({
    description: 'Style tags for better discoverability (casual, formal, vintage, etc.)',
    example: ['formal', 'elegant'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(10)
  styleTags?: string[];

  @ApiPropertyOptional({
    description: 'Status of the post',
    enum: PostStatus,
    example: PostStatus.AVAILABLE,
  })
  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;

  @ApiPropertyOptional({
    description: 'Array of picture URLs to add (does not replace existing images)',
    type: [PictureDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @ArrayMaxSize(10)
  @Type(() => PictureDto)
  pictures?: PictureDto[];

  @ApiPropertyOptional({
    description: 'If true, replaces all existing pictures with the new ones',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  replacePictures?: boolean;
}
