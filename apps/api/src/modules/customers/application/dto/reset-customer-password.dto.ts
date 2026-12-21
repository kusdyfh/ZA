import { IsString, MaxLength, MinLength } from 'class-validator';
import { CustomerPolicy } from '../../domain/policies/customer-policy';

export class ResetCustomerPasswordDto {
  /** The secret from the reset link. */
  @IsString()
  @MinLength(20)
  @MaxLength(200)
  token!: string;

  @IsString()
  @MinLength(CustomerPolicy.PASSWORD_MIN_LENGTH)
  @MaxLength(128)
  newPassword!: string;
}
