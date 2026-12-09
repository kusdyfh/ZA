import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { CustomerPolicy } from '../../domain/policies/customer-policy';

export class RegisterCustomerDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(CustomerPolicy.PASSWORD_MIN_LENGTH)
  @MaxLength(128)
  password!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  @IsOptional()
  @IsBoolean()
  marketingOptIn?: boolean;

  /** A guest cart to merge in — ADR 0018 §3. */
  @IsOptional()
  @IsString()
  @IsUUID()
  guestToken?: string;
}
