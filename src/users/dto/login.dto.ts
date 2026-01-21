// src/auth/dto/login.dto.ts
import { IsString, IsNotEmpty, MinLength, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    description: 'Phone number used during registration (personal phone for individuals, shop phone for businesses)',
    example: '+250788123456',
    examples: {
      individual: {
        value: '+250788123456',
        description: 'Personal phone number (for individual accounts)',
      },
      shop: {
        value: '+250788654321',
        description: 'Shop/business phone number (for shop accounts)',
      },
    },
  })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

  @ApiProperty({
    description: 'Account password',
    example: 'password123',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;
}
