import { IsString, IsNotEmpty, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ForgotPasswordDto {
  @ApiProperty({
    description: 'Phone number of the user',
    example: '+250788123456',
  })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;
}

export class ResetPasswordDto {
  @ApiProperty({
    description: 'Phone number of the user',
    example: '+250788123456',
  })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

  @ApiProperty({
    description: '6-digit reset code sent to the phone number',
    example: '123456',
  })
  @IsString()
  @IsNotEmpty()
  resetCode: string;

  @ApiProperty({
    description: 'New password for the user (minimum 6 characters)',
    example: 'newPassword123',
    minLength: 6,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  newPassword: string;
}
