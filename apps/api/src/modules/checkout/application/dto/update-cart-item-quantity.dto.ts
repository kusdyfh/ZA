import {
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
} from 'class-validator';

export class UpdateCartItemQuantityDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  guestToken!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  variantId!: string;

  @IsInt()
  @IsPositive()
  @Max(99)
  quantity!: number;
}
