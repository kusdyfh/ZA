import { IsString, MaxLength, MinLength } from 'class-validator';
import { CustomerPolicy } from '../../domain/policies/customer-policy';

export class ChangeCustomerPasswordDto {
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  currentPassword!: string;

  @IsString()
  @MinLength(CustomerPolicy.PASSWORD_MIN_LENGTH)
  @MaxLength(128)
  newPassword!: string;
}
