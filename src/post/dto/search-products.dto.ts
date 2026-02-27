import {
  IsString,
  IsNumber,
  IsOptional,
  Min,
  IsEnum,
  IsArray,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Size, Color } from '../entities/post.entity';

export class SearchProductsDto {
  @ApiPropertyOptional({
    description: 'Search query (searches in title, description, brand, category)',
    example: 'dress',
  })
  @IsString()
  @IsOptional()
  q?: string;

  @ApiPropertyOptional({
    description: 'Filter by category',
    example: 'Clothing',
  })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'Filter by brand',
    example: 'Zara',
  })
  @IsString()
  @IsOptional()
  brand?: string;

  @ApiPropertyOptional({
    description: 'Filter by size',
    enum: Size,
    example: Size.M,
  })
  @IsEnum(Size)
  @IsOptional()
  size?: Size;

  @ApiPropertyOptional({
    description: 'Filter by color',
    enum: Color,
    example: Color.BLUE,
  })
  @IsEnum(Color)
  @IsOptional()
  color?: Color;

  @ApiPropertyOptional({
    description: 'Filter by location',
    example: 'Kigali',
  })
  @IsString()
  @IsOptional()
  location?: string;

  @ApiPropertyOptional({
    description: 'Minimum price',
    example: 10000,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Transform(({ value }) => value ? Number(value) : undefined)
  minPrice?: number;

  @ApiPropertyOptional({
    description: 'Maximum price',
    example: 100000,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Transform(({ value }) => value ? Number(value) : undefined)
  maxPrice?: number;

  @ApiPropertyOptional({
    description: 'Filter by style tags',
    example: ['casual', 'summer'],
    type: [String],
  })
  @IsArray()
  @IsOptional()
  @IsString({ each: true })
  styleTags?: string[];

  @ApiPropertyOptional({
    description: 'Page number',
    example: 1,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  @IsOptional()
  @Transform(({ value }) => Number(value))
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Items per page',
    example: 20,
    minimum: 1,
    maximum: 50,
  })
  @IsNumber()
  @Min(1)
  @IsOptional()
  @Transform(({ value }) => Math.min(Number(value), 50))
  limit?: number = 20;
}
