import { IsEnum, ValidateNested, IsObject } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { CreateIndividualUserDto } from './create-individual-user.dto';
import { CreateShopUserDto } from './create-shop-user.dto';
import { AccountType } from '../entities/user.entity';

export class SignupDto {
  @ApiProperty({
    description: 'Type of account to create',
    enum: AccountType,
    example: AccountType.INDIVIDUAL,
  })
  @IsEnum(AccountType)
  accountType: AccountType;

  @ApiProperty({
    description: 'User data based on account type',
    oneOf: [
      { $ref: '#/components/schemas/CreateIndividualUserDto' },
      { $ref: '#/components/schemas/CreateShopUserDto' },
    ],
  })
  @IsObject()
  @ValidateNested()
  @Type((obj) => {
    if (obj?.object?.accountType === AccountType.SHOP) {
      return CreateShopUserDto;
    }
    return CreateIndividualUserDto;
  })
  userData: CreateIndividualUserDto | CreateShopUserDto;
}